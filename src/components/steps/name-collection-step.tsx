'use client';

import type { Friend } from '@/app/page';
import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LogoIcon } from '../icons';
import { useToast } from '@/hooks/use-toast';
import { AnimatePresence, motion } from 'framer-motion';
import { Progress } from '@/components/ui/progress';

type NameCollectionStepProps = {
  friends: Friend[];
  setFriends: (friends: Friend[]) => void;
};

export function NameCollectionStep({ friends, setFriends }: NameCollectionStepProps) {
  const [currentFriendIndex, setCurrentFriendIndex] = useState(0);
  const [currentName, setCurrentName] = useState('');
  const [names, setNames] = useState<string[]>([]);
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [currentFriendIndex]);

  const handleNextFriend = () => {
    const trimmedName = currentName.trim();
    if (trimmedName === '') {
      toast({
        variant: "destructive",
        title: "Who's this?",
        description: `Please enter a name for Friend ${currentFriendIndex + 1}.`,
      });
      return;
    }

    if (names.map(name => name.toLowerCase()).includes(trimmedName.toLowerCase())) {
      toast({
        variant: "destructive",
        title: "Duplicate Name",
        description: `"${trimmedName}" has already been added. Please enter a unique name.`,
      });
      return;
    }

    const newNames = [...names, trimmedName];
    setNames(newNames);
    setCurrentName('');

    if (currentFriendIndex < friends.length - 1) {
      setCurrentFriendIndex(currentFriendIndex + 1);
    } else {
      // Last friend, so we submit
      const updatedFriends = friends.map((friend, index) => ({
        ...friend,
        name: newNames[index],
      }));
      setFriends(updatedFriends);
    }
  };
  
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleNextFriend();
    }
  };

  const progressPercentage = ((currentFriendIndex + 1) / friends.length) * 100;
  const isLastFriend = currentFriendIndex === friends.length - 1;

  return (
    <div className="flex justify-center items-center">
      <Card className="w-full max-w-md shadow-2xl shadow-primary/10 overflow-hidden">
        <CardHeader className="text-center">
          <div className="mx-auto bg-primary/20 text-primary rounded-full p-3 w-fit mb-4">
            <LogoIcon className="h-8 w-8" />
          </div>
          <CardTitle className="text-2xl font-headline">Who's in the Crew?</CardTitle>
          <CardDescription>Let's get everyone's name, one by one.</CardDescription>
        </CardHeader>
        <CardContent className="h-40 flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentFriendIndex}
              initial={{ opacity: 0, x: 50, position: 'absolute' }}
              animate={{ opacity: 1, x: 0, position: 'relative' }}
              exit={{ opacity: 0, x: -50, position: 'absolute' }}
              transition={{ duration: 0.5, ease: 'easeInOut' }}
              className="w-full px-6"
            >
              <div className="space-y-2">
                <Label htmlFor={`friend-${currentFriendIndex}`} className="text-lg">
                  Friend {currentFriendIndex + 1}'s Name
                </Label>
                <Input
                  ref={inputRef}
                  id={`friend-${currentFriendIndex}`}
                  placeholder="e.g., Aileen, Kia, Aivee"
                  value={currentName}
                  onChange={(e) => setCurrentName(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="text-lg h-12"
                />
              </div>
            </motion.div>
          </AnimatePresence>
        </CardContent>
        <CardFooter className="flex-col gap-4">
          <Button className="w-full" size="lg" onClick={handleNextFriend}>
            {isLastFriend ? "Let's Split!" : 'Next Friend'}
          </Button>
          <Progress value={progressPercentage} className="w-full h-2 transition-all" />
        </CardFooter>
      </Card>
    </div>
  );
}
