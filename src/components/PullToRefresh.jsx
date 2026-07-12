import React, { useState, useRef, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';

const THRESHOLD = 80;
const MAX_PULL = 120;

export default function PullToRefresh({ onRefresh, children, className, style }) {
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const touchStartY = useRef(0);
  const pullingRef = useRef(false);
  const pullDistanceRef = useRef(0);
  const refreshingRef = useRef(false);

  const handleTouchStart = useCallback((e) => {
    if (window.scrollY <= 0 && !refreshingRef.current) {
      touchStartY.current = e.touches[0].clientY;
      pullingRef.current = true;
      setIsPulling(true);
    }
  }, []);

  const handleTouchMove = useCallback((e) => {
    if (!pullingRef.current) return;
    const currentY = e.touches[0].clientY;
    const distance = currentY - touchStartY.current;
    if (distance > 0) {
      const newDistance = Math.min(distance * 0.5, MAX_PULL);
      pullDistanceRef.current = newDistance;
      setPullDistance(newDistance);
    }
  }, []);

  const handleTouchEnd = useCallback(async () => {
    if (!pullingRef.current) return;
    pullingRef.current = false;
    setIsPulling(false);
    const currentPull = pullDistanceRef.current;
    if (currentPull >= THRESHOLD && !refreshingRef.current) {
      refreshingRef.current = true;
      setRefreshing(true);
      setPullDistance(THRESHOLD);
      try {
        await onRefresh();
      } catch (e) {
        console.error('Pull to refresh error:', e);
      }
      refreshingRef.current = false;
      setRefreshing(false);
    }
    pullDistanceRef.current = 0;
    setPullDistance(0);
  }, [onRefresh]);

  const progress = Math.min(pullDistance / THRESHOLD, 1);
  const indicatorHeight = refreshing ? THRESHOLD : pullDistance;
  const transitionStyle = isPulling ? 'none' : 'height 0.2s ease-out';

  return (
    <div
      className={className}
      style={style}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="flex items-center justify-center overflow-hidden"
        style={{ height: indicatorHeight, transition: transitionStyle }}
      >
        <RefreshCw
          size={24}
          className={`text-primary ${refreshing ? 'animate-spin' : ''}`}
          style={{
            transform: refreshing ? undefined : `rotate(${progress * 360}deg)`,
            transition: isPulling ? 'none' : 'transform 0.15s ease-out',
          }}
        />
      </div>
      {children}
    </div>
  );
}