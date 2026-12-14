import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
  className?: string;
}

export const Layout: React.FC<LayoutProps> = ({ children, className = '' }) => {
  return (
    <div className="min-h-screen w-full flex justify-center items-start pt-0 sm:pt-4 pb-0 sm:pb-4">
      <div className={`w-full max-w-[480px] bg-white sm:rounded-3xl shadow-2xl min-h-[100vh] sm:min-h-[90vh] sm:max-h-[95vh] flex flex-col relative overflow-hidden ${className}`}>
        {children}
      </div>
    </div>
  );
};