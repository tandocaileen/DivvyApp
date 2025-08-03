'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { UsersIcon } from '../icons';
import { Plus, Minus } from 'lucide-react';

type FriendCountStepProps = {
  setFriendCount: (count: number) => void;
};

export function FriendCountStep({ setFriendCount }: FriendCountStepProps) {
  const [count, setCount] = useState(2);
  const min = 2;
  const max = 10;

  const handleIncrement = () => {
    setCount(prev => Math.min(max, prev + 1));
  }

  const handleDecrement = () => {
    setCount(prev => Math.max(min, prev - 1));
  }

  return (
    <div className="flex justify-center items-center">
      <Card className="w-full max-w-md shadow-2xl shadow-primary/10">
        <CardHeader className="text-center">
            <div className="mx-auto bg-primary/20 text-primary rounded-full p-3 w-fit mb-4">
                <UsersIcon className="h-8 w-8" />
            </div>
          <CardTitle className="text-2xl font-headline">Share with Friends!</CardTitle>
          <CardDescription>How many people are splitting the bill?</CardDescription>
        </CardHeader>
        <CardContent className="py-8">
            <div className="grid grid-cols-1 gap-6">
                <div className="flex justify-center items-center gap-4">
                    <Button variant="outline" size="icon" onClick={handleDecrement} disabled={count === min}>
                        <Minus className="h-4 w-4" />
                    </Button>
                    <span className="text-5xl font-bold font-headline text-primary w-24 text-center">{count}</span>
                    <Button variant="outline" size="icon" onClick={handleIncrement} disabled={count === max}>
                        <Plus className="h-4 w-4" />
                    </Button>
                </div>
                <Slider
                    value={[count]}
                    min={min}
                    max={max}
                    step={1}
                    onValueChange={(value) => setCount(value[0])}
                    className="flex-1"
                />
            </div>
        </CardContent>
        <CardFooter>
          <Button className="w-full" size="lg" onClick={() => setFriendCount(count)}>
            Continue
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
