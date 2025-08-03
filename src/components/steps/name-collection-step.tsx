'use client';

import type { Friend } from '@/app/page';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { LogoIcon } from '../icons';
import { useToast } from '@/hooks/use-toast';

type NameCollectionStepProps = {
  friends: Friend[];
  setFriends: (friends: Friend[]) => void;
};

export function NameCollectionStep({ friends, setFriends }: NameCollectionStepProps) {
  const [names, setNames] = useState(friends.map(f => f.name));
  const { toast } = useToast();

  const handleNameChange = (index: number, newName: string) => {
    const updatedNames = [...names];
    updatedNames[index] = newName;
    setNames(updatedNames);
  };

  const handleSubmit = () => {
    if (names.some(name => name.trim() === '')) {
      toast({
        variant: "destructive",
        title: "Oh no!",
        description: "Please give every friend a name.",
      })
      return;
    }
    const updatedFriends = friends.map((friend, index) => ({
      ...friend,
      name: names[index].trim(),
    }));
    setFriends(updatedFriends);
  };

  return (
    <div className="flex justify-center items-center">
      <Card className="w-full max-w-md shadow-2xl shadow-primary/10">
        <CardHeader className="text-center">
            <div className="mx-auto bg-primary/20 text-primary rounded-full p-3 w-fit mb-4">
                <LogoIcon className="h-8 w-8" />
            </div>
          <CardTitle className="text-2xl font-headline">Who's in the Crew?</CardTitle>
          <CardDescription>Let's get everyone's name.</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-64 pr-4">
            <div className="space-y-4">
              {friends.map((friend, index) => (
                <div key={friend.id} className="space-y-2 animate-in fade-in-0 slide-in-from-bottom-4 duration-500" style={{ animationDelay: `${index * 50}ms`}}>
                  <Label htmlFor={`friend-${index}`}>Friend {index + 1}</Label>
                  <Input
                    id={`friend-${index}`}
                    placeholder={`e.g., Aileen, Kia, Aivee`}
                    value={names[index]}
                    onChange={(e) => handleNameChange(index, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
        <CardFooter>
          <Button className="w-full" size="lg" onClick={handleSubmit}>
            Let's Split!
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
