import React, { useState } from 'react';
import { useMascot } from '../context/MascotContext';

interface RunawayButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

const JUMPS = [
  { x: 110, y: -38 },
  { x: -95, y: 42 },
  { x: 85, y: 36 },
];

export function RunawayButton({
  children,
  className = '',
  onClick,
  type = 'button',
  disabled,
  ...rest
}: RunawayButtonProps) {
  const { setMood, sayDirect, sayLine } = useMascot();
  const [chaseCount, setChaseCount] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [surrendered, setSurrendered] = useState(false);

  const handleMouseEnter = () => {
    if (disabled || surrendered) return;

    if (chaseCount < 3) {
      const nextJump = JUMPS[chaseCount % JUMPS.length];
      setOffset(nextJump);
      setChaseCount((prev) => prev + 1);
      setMood('ANNOYED', 4500);
      sayLine('runaway');
    } else {
      setOffset({ x: 0, y: 0 });
      setSurrendered(true);
      setMood('ANNOYED', 2500);
      sayDirect('Fine. You win.', 'ANNOYED');
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    setOffset({ x: 0, y: 0 });
    onClick?.(e);
  };

  return (
    <button
      {...rest}
      type={type}
      disabled={disabled}
      data-runaway-btn="true"
      onMouseEnter={handleMouseEnter}
      onClick={handleClick}
      style={{
        transform: `translate(${offset.x}px, ${offset.y}px)`,
        transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className={className}
    >
      {children}
    </button>
  );
}
