import React from 'react';
import { getStatusBadgeClass } from '@/lib/utils';

export default function StatusBadge({ status, className = '' }) {
  if (!status) return null;
  return (
    <span className={`badge ${getStatusBadgeClass(status)} ${className}`}>
      {status}
    </span>
  );
}
