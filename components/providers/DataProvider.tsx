'use client';
import React, { createContext, useContext } from 'react';
const DataContext = createContext<any>(null);
export const useData = () => useContext(DataContext);
export const DataProvider: React.FC<{ initialData: any[]; children: React.ReactNode }> = ({ children }) => {
  return <DataContext.Provider value={{}}>{children}</DataContext.Provider>;
};
