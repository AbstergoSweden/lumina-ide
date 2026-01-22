import React from 'react';

interface StopIconProps {
    className?: string;
}

export const StopIcon: React.FC<StopIconProps> = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
    </svg>
);

export default StopIcon;
