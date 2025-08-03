'use client';

import { useState } from 'react';
import { FriendCountStep } from '@/components/steps/friend-count-step';
import { NameCollectionStep } from '@/components/steps/name-collection-step';
import { ExpenseManager } from '@/components/steps/expense-manager';
import { LogoIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { AnimatePresence, motion } from 'framer-motion';
import { InteractiveBackground } from '@/components/interactive-background';

export type Friend = {
  id: string;
  name: string;
};

export type Expense = {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
  sharedWith: string[];
};

export default function Home() {
  const [step, setStep] = useState(1);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  const handleSetFriendCount = (count: number) => {
    const newFriends = Array.from({ length: count }, (_, i) => ({ id: `friend-${i}`, name: '' }));
    setFriends(newFriends);
    setStep(2);
  };

  const handleSetFriendNames = (updatedFriends: Friend[]) => {
    setFriends(updatedFriends);
    setStep(3);
  };

  const handleAddExpense = (expense: Omit<Expense, 'id'>) => {
    setExpenses([...expenses, { ...expense, id: `expense-${Date.now()}` }]);
  };

  const handleUpdateExpense = (updatedExpense: Expense) => {
    setExpenses(expenses.map(exp => exp.id === updatedExpense.id ? updatedExpense : exp));
  };

  const handleRemoveExpense = (expenseId: string) => {
    setExpenses(expenses.filter(exp => exp.id !== expenseId));
  };

  const handleReset = () => {
    setStep(1);
    setFriends([]);
    setExpenses([]);
  };
  
  const handleBack = () => {
    if (step === 2) {
      setStep(1);
    } else if (step === 3) {
      setStep(1); // Go back to friend count from expense manager
      setExpenses([]); // Also reset expenses
    }
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center p-4 sm:p-8 overflow-hidden">
      <InteractiveBackground />
      <div className="w-full max-w-7xl mx-auto z-10">
        <header className="flex justify-between items-center w-full mb-8">
            <div className="flex items-center gap-3">
                <div className="bg-white rounded-full p-2 shadow-md">
                    <LogoIcon className="h-8 w-8 text-primary" />
                </div>
                <h1 className="text-2xl md:text-3xl font-bold font-headline text-primary-foreground/80 tracking-tight">
                    DivvyApp
                </h1>
            </div>
            {step > 1 && (
              <Button variant="ghost" onClick={handleBack} className="transition-all hover:bg-white/20 text-white">Back</Button>
            )}
        </header>

        <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5, ease: 'easeInOut' }}
              className="w-full"
            >
              {step === 1 && <FriendCountStep setFriendCount={handleSetFriendCount} />}
              {step === 2 && <NameCollectionStep friends={friends} setFriends={handleSetFriendNames} />}
              {step === 3 && (
                <ExpenseManager
                  friends={friends}
                  expenses={expenses}
                  addExpense={handleAddExpense}
                  updateExpense={handleUpdateExpense}
                  removeExpense={handleRemoveExpense}
                  reset={handleReset}
                />
              )}
            </motion.div>
        </AnimatePresence>
      </div>
    </main>
  );
}
