import crypto from 'crypto';
import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth';
import {
  claimIdempotencyKey,
  createShuffledDeck,
  deleteBlackjackSession,
  ensureTableExists,
  evaluateBlackjackHand,
  generateSafeId,
  getActiveBlackjackForUser,
  getBlackjackSession,
  rollDicePair,
  saveBlackjackSession,
  settleGameRound,
  type BlackjackSession,
  type GameOutcome,
} from '../services/casinoService';
import { runFirestoreQuery } from '../services/firestoreRest';
import type { GameHistoryRecord } from './playerController';

function parseBetAmount(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || !Number.isInteger(raw)) {
    return null;
  }
  if (raw <= 0) return null;
  return raw;
}

export async function startBlackjack(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.auth || !req.player) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const { betAmount: rawBet, tableId: rawTableId, requestId } = (req.body || {}) as {
      betAmount?: number;
      tableId?: string;
      requestId?: string;
    };

    if (!claimIdempotencyKey(requestId)) {
      res.status(409).json({ error: 'Duplicate request ignored.' });
      return;
    }

    const existingActive = getActiveBlackjackForUser(req.auth.uid);
    if (existingActive) {
      const playerEval = evaluateBlackjackHand(existingActive.playerHand);
      res.json({
        resumed: true,
        sessionId: existingActive.sessionId,
        status: 'ACTIVE',
        betAmount: existingActive.betAmount,
        tableId: existingActive.tableId,
        playerHand: existingActive.playerHand,
        playerTotal: playerEval.total,
        dealerVisibleHand: [existingActive.dealerHand[0]],
        dealerHiddenCount: existingActive.dealerHand.length - 1,
        balance: req.player.balance,
      });
      return;
    }

    const betAmount = parseBetAmount(rawBet);
    if (!betAmount) {
      res.status(400).json({ error: 'Bet amount must be a positive integer.' });
      return;
    }

    const tableId = rawTableId || 'tbl_bj_royal';
    const table = await ensureTableExists(tableId, 'blackjack', req.auth.idToken);

    if (betAmount < table.minBet || betAmount > table.maxBet) {
      res.status(400).json({
        error: `Bet must be between ${table.minBet} and ${table.maxBet} chips for ${table.tableName}.`,
      });
      return;
    }

    if (req.player.balance < betAmount) {
      res.status(400).json({ error: 'Insufficient virtual chip balance for this bet.' });
      return;
    }

    const deck = createShuffledDeck();
    const playerHand = [deck.pop()!, deck.pop()!];
    const dealerHand = [deck.pop()!, deck.pop()!];

    const playerEval = evaluateBlackjackHand(playerHand);
    const dealerEval = evaluateBlackjackHand(dealerHand);

    // Check immediate natural Blackjack
    if (playerEval.isBlackjack || dealerEval.isBlackjack) {
      let result: GameOutcome = 'DRAW';
      let summary = '';
      if (playerEval.isBlackjack && dealerEval.isBlackjack) {
        result = 'DRAW';
        summary = `Natural Blackjack tie (21 vs 21)`;
      } else if (playerEval.isBlackjack) {
        result = 'WIN';
        summary = `Natural Blackjack! (${playerHand[0].rank} + ${playerHand[1].rank} = 21)`;
      } else {
        result = 'LOSS';
        summary = `Dealer hit Natural Blackjack (21 vs ${playerEval.total})`;
      }

      const settlement = await settleGameRound({
        player: req.player,
        idToken: req.auth.idToken,
        tableId: table.tableId,
        gameType: 'blackjack',
        betAmount,
        result,
        summary,
      });

      res.json({
        sessionId: generateSafeId('bj'),
        status: 'SETTLED',
        betAmount,
        tableId: table.tableId,
        playerHand,
        playerTotal: playerEval.total,
        dealerHand,
        dealerTotal: dealerEval.total,
        result,
        payout: settlement.chipsWon,
        netDelta: settlement.netDelta,
        balance: settlement.newBalance,
        profile: settlement.updatedProfile,
        summary,
      });
      return;
    }

    const sessionId = generateSafeId('bj');
    const session: BlackjackSession = {
      sessionId,
      uid: req.auth.uid,
      tableId: table.tableId,
      betAmount,
      deck,
      playerHand,
      dealerHand,
      status: 'ACTIVE',
      createdAt: Date.now(),
      settling: false,
    };

    saveBlackjackSession(session);

    res.json({
      sessionId,
      status: 'ACTIVE',
      betAmount,
      tableId: table.tableId,
      playerHand,
      playerTotal: playerEval.total,
      dealerVisibleHand: [dealerHand[0]],
      dealerHiddenCount: 1,
      balance: req.player.balance,
    });
  } catch (err) {
    console.error('Blackjack start error:', err);
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to start Blackjack.' });
  }
}

export async function actionBlackjack(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.auth || !req.player) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const { sessionId, action } = (req.body || {}) as {
      sessionId?: string;
      action?: 'hit' | 'stand';
    };

    if (!sessionId || (action !== 'hit' && action !== 'stand')) {
      res.status(400).json({ error: 'Valid sessionId and action ("hit" or "stand") are required.' });
      return;
    }

    const session = getBlackjackSession(sessionId);
    if (!session || session.uid !== req.auth.uid) {
      res.status(404).json({ error: 'Active Blackjack session not found.' });
      return;
    }

    if (session.status !== 'ACTIVE' || session.settling) {
      res.status(409).json({ error: 'This Blackjack round has already concluded.' });
      return;
    }

    if (action === 'hit') {
      const drawn = session.deck.pop();
      if (!drawn) {
        res.status(500).json({ error: 'Deck exhausted unexpectedly.' });
        return;
      }
      session.playerHand.push(drawn);
      const playerEval = evaluateBlackjackHand(session.playerHand);

      if (playerEval.isBust) {
        session.settling = true;
        const dealerEval = evaluateBlackjackHand(session.dealerHand);
        const summary = `Player busted with ${playerEval.total} against dealer ${dealerEval.total}`;

        try {
          const settlement = await settleGameRound({
            player: req.player,
            idToken: req.auth.idToken,
            tableId: session.tableId,
            gameType: 'blackjack',
            betAmount: session.betAmount,
            result: 'LOSS',
            summary,
          });
          session.status = 'SETTLED';
          deleteBlackjackSession(sessionId);

          res.json({
            sessionId,
            status: 'SETTLED',
            betAmount: session.betAmount,
            tableId: session.tableId,
            playerHand: session.playerHand,
            playerTotal: playerEval.total,
            dealerHand: session.dealerHand,
            dealerTotal: dealerEval.total,
            result: 'LOSS',
            payout: 0,
            netDelta: settlement.netDelta,
            balance: settlement.newBalance,
            profile: settlement.updatedProfile,
            summary,
          });
          return;
        } catch (err) {
          session.settling = false;
          throw err;
        }
      }

      if (playerEval.total < 21) {
        res.json({
          sessionId,
          status: 'ACTIVE',
          betAmount: session.betAmount,
          tableId: session.tableId,
          playerHand: session.playerHand,
          playerTotal: playerEval.total,
          dealerVisibleHand: [session.dealerHand[0]],
          dealerHiddenCount: 1,
          balance: req.player.balance,
        });
        return;
      }
      // If player hit exactly 21, fall through to dealer resolution
    }

    // Stand (or player reached 21) -> Dealer draws until total >= 17
    session.settling = true;
    let dealerEval = evaluateBlackjackHand(session.dealerHand);
    while (dealerEval.total < 17 && session.deck.length > 0) {
      session.dealerHand.push(session.deck.pop()!);
      dealerEval = evaluateBlackjackHand(session.dealerHand);
    }

    const playerEval = evaluateBlackjackHand(session.playerHand);
    let result: GameOutcome = 'DRAW';
    let summary = '';

    if (dealerEval.isBust) {
      result = 'WIN';
      summary = `Dealer busted (${dealerEval.total}) vs Player ${playerEval.total}`;
    } else if (playerEval.total > dealerEval.total) {
      result = 'WIN';
      summary = `Player ${playerEval.total} beat Dealer ${dealerEval.total}`;
    } else if (playerEval.total < dealerEval.total) {
      result = 'LOSS';
      summary = `Dealer ${dealerEval.total} beat Player ${playerEval.total}`;
    } else {
      result = 'DRAW';
      summary = `Push at ${playerEval.total}`;
    }

    try {
      const settlement = await settleGameRound({
        player: req.player,
        idToken: req.auth.idToken,
        tableId: session.tableId,
        gameType: 'blackjack',
        betAmount: session.betAmount,
        result,
        summary,
      });

      session.status = 'SETTLED';
      deleteBlackjackSession(sessionId);

      res.json({
        sessionId,
        status: 'SETTLED',
        betAmount: session.betAmount,
        tableId: session.tableId,
        playerHand: session.playerHand,
        playerTotal: playerEval.total,
        dealerHand: session.dealerHand,
        dealerTotal: dealerEval.total,
        result,
        payout: settlement.chipsWon,
        netDelta: settlement.netDelta,
        balance: settlement.newBalance,
        profile: settlement.updatedProfile,
        summary,
      });
    } catch (err) {
      session.settling = false;
      throw err;
    }
  } catch (err) {
    console.error('Blackjack action error:', err);
    res.status(400).json({ error: err instanceof Error ? err.message : 'Blackjack action failed.' });
  }
}

export async function playDiceDuel(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.auth || !req.player) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const { betAmount: rawBet, tableId: rawTableId, requestId } = (req.body || {}) as {
      betAmount?: number;
      tableId?: string;
      requestId?: string;
    };

    if (!claimIdempotencyKey(requestId)) {
      res.status(409).json({ error: 'Duplicate roll request ignored.' });
      return;
    }

    const betAmount = parseBetAmount(rawBet);
    if (!betAmount) {
      res.status(400).json({ error: 'Bet amount must be a positive integer.' });
      return;
    }

    const tableId = rawTableId || 'tbl_dd_arena';
    const table = await ensureTableExists(tableId, 'dice-duel', req.auth.idToken);

    if (betAmount < table.minBet || betAmount > table.maxBet) {
      res.status(400).json({
        error: `Bet must be between ${table.minBet} and ${table.maxBet} chips for ${table.tableName}.`,
      });
      return;
    }

    if (req.player.balance < betAmount) {
      res.status(400).json({ error: 'Insufficient virtual chip balance for this bet.' });
      return;
    }

    const playerDice = rollDicePair();
    const dealerDice = rollDicePair();
    const playerTotal = playerDice[0] + playerDice[1];
    const dealerTotal = dealerDice[0] + dealerDice[1];

    let result: GameOutcome = 'DRAW';
    if (playerTotal > dealerTotal) result = 'WIN';
    else if (playerTotal < dealerTotal) result = 'LOSS';

    const summary = `Rolled [${playerDice[0]}, ${playerDice[1]}] (${playerTotal}) vs House [${dealerDice[0]}, ${dealerDice[1]}] (${dealerTotal})`;

    const settlement = await settleGameRound({
      player: req.player,
      idToken: req.auth.idToken,
      tableId: table.tableId,
      gameType: 'dice-duel',
      betAmount,
      result,
      summary,
    });

    res.json({
      gameId: settlement.gameId,
      tableId: table.tableId,
      betAmount,
      playerDice,
      dealerDice,
      playerTotal,
      dealerTotal,
      result,
      payout: settlement.chipsWon,
      netDelta: settlement.netDelta,
      balance: settlement.newBalance,
      profile: settlement.updatedProfile,
      summary,
    });
  } catch (err) {
    console.error('Dice Duel error:', err);
    res.status(400).json({ error: err instanceof Error ? err.message : 'Dice Duel failed.' });
  }
}

export async function playHighCard(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.auth || !req.player) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const { betAmount: rawBet, tableId: rawTableId, requestId } = (req.body || {}) as {
      betAmount?: number;
      tableId?: string;
      requestId?: string;
    };

    if (!claimIdempotencyKey(requestId)) {
      res.status(409).json({ error: 'Duplicate draw request ignored.' });
      return;
    }

    const betAmount = parseBetAmount(rawBet);
    if (!betAmount) {
      res.status(400).json({ error: 'Bet amount must be a positive integer.' });
      return;
    }

    const tableId = rawTableId || 'tbl_hc_vault';
    const table = await ensureTableExists(tableId, 'high-card', req.auth.idToken);

    if (betAmount < table.minBet || betAmount > table.maxBet) {
      res.status(400).json({
        error: `Bet must be between ${table.minBet} and ${table.maxBet} chips for ${table.tableName}.`,
      });
      return;
    }

    if (req.player.balance < betAmount) {
      res.status(400).json({ error: 'Insufficient virtual chip balance for this bet.' });
      return;
    }

    const deck = createShuffledDeck();
    const playerIdx = crypto.randomInt(0, deck.length);
    const playerCard = deck.splice(playerIdx, 1)[0];
    const dealerIdx = crypto.randomInt(0, deck.length);
    const dealerCard = deck.splice(dealerIdx, 1)[0];

    let result: GameOutcome = 'DRAW';
    if (playerCard.value > dealerCard.value) result = 'WIN';
    else if (playerCard.value < dealerCard.value) result = 'LOSS';

    const suitSymbol: Record<string, string> = {
      spades: '♠',
      hearts: '♥',
      diamonds: '♦',
      clubs: '♣',
    };
    const summary = `Player ${playerCard.rank}${suitSymbol[playerCard.suit]} vs Dealer ${dealerCard.rank}${suitSymbol[dealerCard.suit]}`;

    const settlement = await settleGameRound({
      player: req.player,
      idToken: req.auth.idToken,
      tableId: table.tableId,
      gameType: 'high-card',
      betAmount,
      result,
      summary,
    });

    res.json({
      gameId: settlement.gameId,
      tableId: table.tableId,
      betAmount,
      playerCard,
      dealerCard,
      result,
      payout: settlement.chipsWon,
      netDelta: settlement.netDelta,
      balance: settlement.newBalance,
      profile: settlement.updatedProfile,
      summary,
    });
  } catch (err) {
    console.error('High Card error:', err);
    res.status(400).json({ error: err instanceof Error ? err.message : 'High Card failed.' });
  }
}

export async function getGameHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const games = await runFirestoreQuery<GameHistoryRecord>(
      {
        collectionId: 'games',
        whereField: 'uid',
        whereValue: req.auth.uid,
        limit: 50,
      },
      req.auth.idToken
    );

    games.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    res.json({ games });
  } catch (err) {
    console.error('getGameHistory error:', err);
    res.status(500).json({ error: 'Failed to load game history.' });
  }
}
