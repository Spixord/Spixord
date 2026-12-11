import React, { createContext, type ReactNode, useContext } from 'react';

const SidebarContext = createContext({ isExpanded: true });

export const SidebarProvider = SidebarContext.Provider;
export const useSidebar = () => useContext(SidebarContext);

// Renders its children only while the sidebar is expanded
export const ExpandedOnly: React.FC<{ children: ReactNode }> = ({
    children,
}) => (useSidebar().isExpanded ? <>{children}</> : null);
