'use client';

import type { Friend, Expense } from '@/app/page';
import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { motion } from 'framer-motion';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { CoinsIcon, HandHeartIcon, UsersIcon } from '../icons';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '../ui/separator';
import { CheckCircle2, Copy, Pencil, Trash2, CheckSquare, Square, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Checkbox } from '../ui/checkbox';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';


type ExpenseManagerProps = {
  friends: Friend[];
  expenses: Expense[];
  addExpense: (expense: Omit<Expense, 'id'>) => void;
  updateExpense: (expense: Expense) => void;
  removeExpense: (id: string) => void;
  reset: () => void;
};

const expenseSchema = z.object({
  description: z.string().min(1, 'Description is required.'),
  amount: z.coerce.number().positive('Amount must be positive.'),
  paidBy: z.string().min(1, 'Please select who paid.'),
  sharedWith: z.array(z.string()).min(1, 'Expense must be shared with at least one friend.')
});

function SettlementSummary({ friends, expenses }: { friends: Friend[], expenses: Expense[] }) {
  const [transactions, setTransactions] = useState<{ from: string; to: string; amount: number; paid: boolean }[]>([]);
  const { toast } = useToast();
  const [totalExpense, setTotalExpense] = useState(0);
  const [balances, setBalances] = useState(new Map<string, number>());

  useEffect(() => {
    if (friends.length === 0) {
      setTransactions([]);
      setBalances(new Map());
      return;
    }

    const newBalances = new Map<string, number>();
    friends.forEach(friend => newBalances.set(friend.id, 0));

    let currentTotalExpense = 0;
    expenses.forEach(expense => {
      currentTotalExpense += expense.amount;
      const sharePerPerson = expense.amount / expense.sharedWith.length;
      
      // Credit the payer
      newBalances.set(expense.paidBy, (newBalances.get(expense.paidBy) || 0) + expense.amount);
      
      // Debit the sharers
      expense.sharedWith.forEach(friendId => {
        newBalances.set(friendId, (newBalances.get(friendId) || 0) - sharePerPerson);
      });
    });
    setTotalExpense(currentTotalExpense);
    setBalances(newBalances);

    const debtors = friends
      .filter(f => (newBalances.get(f.id) || 0) < -0.01)
      .map(f => ({ id: f.id, name: f.name, amount: newBalances.get(f.id) || 0 }));
    
    const creditors = friends
      .filter(f => (newBalances.get(f.id) || 0) > 0.01)
      .map(f => ({ id: f.id, name: f.name, amount: newBalances.get(f.id) || 0 }));

    const newTransactions: { from: string; to: string; amount: number; paid: boolean }[] = [];

    let debtorIndex = 0;
    let creditorIndex = 0;

    while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
      const debtor = debtors[debtorIndex];
      const creditor = creditors[creditorIndex];
      const amountToTransfer = Math.min(-debtor.amount, creditor.amount);

      if (amountToTransfer > 0.01) {
        newTransactions.push({
          from: debtor.id,
          to: creditor.id,
          amount: amountToTransfer,
          paid: false,
        });

        debtor.amount += amountToTransfer;
        creditor.amount -= amountToTransfer;
      }

      if (Math.abs(debtor.amount) < 0.01) {
        debtorIndex++;
      }
      if (Math.abs(creditor.amount) < 0.01) {
        creditorIndex++;
      }
    }
    setTransactions(newTransactions);
  }, [friends, expenses]);

  const handleMarkAsPaid = (index: number) => {
    const newTransactions = [...transactions];
    newTransactions[index].paid = !newTransactions[index].paid;
    setTransactions(newTransactions);
  };

  const getFriendName = (id: string) => friends.find(f => f.id === id)?.name || 'Someone';
  
  const getSharedWithText = (expense: Expense) => {
    if (expense.sharedWith.length === friends.length) {
      return 'all';
    }
    return expense.sharedWith.map(getFriendName).join(', ');
  };

  const handleCopyBreakdown = () => {
    if (navigator.clipboard) {
      const expenseLogText = expenses.length > 0 
        ? "--- Expense Log ---\n" + expenses
            .map(e => `${e.description} (₱${e.amount.toFixed(2)}) - Paid by ${getFriendName(e.paidBy)} for ${getSharedWithText(e)}`)
            .join('\n')
        : "";

      const settlementText = transactions.length > 0 
        ? "--- How to Settle Up ---\n" + transactions
            .map(t => `${getFriendName(t.from)} pays ${getFriendName(t.to)}: ₱${t.amount.toFixed(2)}`)
            .join('\n')
        : "--- Everyone is settled up! ---";
      
      const totalText = `\n--- Total Expenses: ₱${totalExpense.toFixed(2)} ---`;
      
      const breakdownText = [expenseLogText, settlementText, totalText].filter(Boolean).join('\n\n');

      navigator.clipboard.writeText(breakdownText).then(() => {
        toast({
          title: "Breakdown Copied!",
          description: "You can now paste the full summary.",
        });
      }).catch(err => {
        toast({
          variant: "destructive",
          title: "Oops!",
          description: "Could not copy breakdown to clipboard.",
        });
        console.error('Failed to copy text: ', err);
      });
    }
  };
  
  const getTotalsPaid = (friendId: string) => {
    return expenses
      .filter(e => e.paidBy === friendId)
      .reduce((sum, e) => sum + e.amount, 0);
  };

  const getTotalShare = (friendId: string) => {
    return expenses
      .filter(e => e.sharedWith.includes(friendId))
      .reduce((sum, e) => sum + (e.amount / e.sharedWith.length), 0);
  };
  
  if (expenses.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-10">
        <CoinsIcon className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
        Add an expense to see the magic happen!
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <p className="text-muted-foreground">Total Expenses</p>
        <p className="text-4xl font-bold font-headline text-primary">
          ₱{totalExpense.toFixed(2)}
        </p>
      </div>
      <Separator />
      <div>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-center">How to Settle Up</h3>
          {transactions.length > 0 && (
            <Button variant="ghost" size="sm" onClick={handleCopyBreakdown}>
              <Copy className="mr-2 h-4 w-4" />
              Copy Breakdown
            </Button>
          )}
        </div>
        {transactions.length === 0 ? (
          <div className="text-center text-muted-foreground p-4 bg-accent/50 rounded-lg">
            <p className="font-medium text-lg">Everyone is settled up! 🎉</p>
            <p>No payments needed.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {transactions.map((t, i) => (
              <motion.li 
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: i * 0.1 }}
                className={cn(
                  "flex items-center justify-between bg-background p-3 rounded-lg shadow-sm border transition-all",
                  t.paid && "bg-green-500/10 border-green-500/30"
                )}
              >
                <div className="flex items-center gap-3">
                  <div className="flex-grow">
                    <div className="flex items-center gap-2 text-sm sm:text-base">
                      <span className={cn("font-medium text-primary", t.paid && "line-through text-muted-foreground")}>{getFriendName(t.from)}</span>
                      <span className={cn(t.paid && "line-through text-muted-foreground")}>pays</span>
                      <span className={cn("font-medium text-primary", t.paid && "line-through text-muted-foreground")}>{getFriendName(t.to)}</span>
                    </div>
                    <span className={cn("font-bold text-lg text-primary", t.paid && "line-through text-muted-foreground")}>₱{t.amount.toFixed(2)}</span>
                  </div>
                </div>
                <Button 
                  size="sm" 
                  variant={t.paid ? "ghost" : "outline"}
                  onClick={() => handleMarkAsPaid(i)}
                  className={cn(t.paid && "text-green-500 hover:bg-green-500/20 hover:text-green-600")}
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  {t.paid ? "Paid" : "Mark Paid"}
                </Button>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
      <Accordion type="single" collapsible className="w-full">
        <AccordionItem value="item-1">
          <AccordionTrigger>
            <div className="flex items-center gap-2 text-muted-foreground">
              <HelpCircle className="h-4 w-4" />
              How is this calculated?
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="prose prose-sm dark:prose-invert text-muted-foreground space-y-4">
              <p>We use the "debt simplification" method to ensure everyone pays their fair share with the fewest number of transactions.</p>
              
              <div>
                <h4 className="font-semibold text-foreground mb-2">Step 1: Calculate Individual Balances</h4>
                <p>First, we determine each person's balance based on what they paid versus what they should have paid (their share).</p>
                <code className="text-xs p-1 bg-muted rounded-sm block my-2 text-center">Balance = Total Amount Paid - Total Share Owed</code>
                <ul className="space-y-2 text-xs">
                  {friends.map(friend => {
                    const totalPaid = getTotalsPaid(friend.id);
                    const totalShare = getTotalShare(friend.id);
                    const balance = balances.get(friend.id) || 0;
                    return (
                      <li key={friend.id} className="p-2 bg-muted/50 rounded-md">
                        <p className="font-bold text-foreground">{friend.name}</p>
                        <div className="flex justify-between"><span>Total Paid:</span> <span>₱{totalPaid.toFixed(2)}</span></div>
                        <div className="flex justify-between"><span>Total Share:</span> <span>- ₱{totalShare.toFixed(2)}</span></div>
                        
                        <div className="pl-4 mt-1 border-l-2 border-dashed border-border/50">
                          {expenses.filter(e => e.sharedWith.includes(friend.id)).map(expense => {
                            const share = expense.amount / expense.sharedWith.length;
                            return (
                              <div key={expense.id} className="flex justify-between text-muted-foreground">
                                <span>- {expense.description}:</span>
                                <span>₱{share.toFixed(2)}</span>
                              </div>
                            )
                          })}
                        </div>
                        
                        <Separator className="my-1 bg-border" />
                        <div className={`flex justify-between font-bold ${balance > 0 ? 'text-green-400' : balance < 0 ? 'text-red-400' : ''}`}>
                          <span>Balance:</span>
                          <span>{balance >= 0 ? `₱${balance.toFixed(2)}` : `-₱${Math.abs(balance).toFixed(2)}`}</span>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>

              <div>
                <h4 className="font-semibold text-foreground mb-2">Step 2: Identify Who Owes and Who is Owed</h4>
                <p>
                  A positive balance means the person is a <strong className="text-green-400">creditor</strong> (they are owed money). A negative balance means they are a <strong className="text-red-400">debtor</strong> (they owe money).
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-foreground mb-2">Step 3: Simplify the Payments</h4>
                <p>
                  Finally, we calculate the most direct way to settle all debts. The algorithm matches the largest debtor with the largest creditor, transferring money until one of them is settled. This process repeats until all balances are zero, resulting in the minimal number of payments shown above.
                </p>
              </div>

            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

function EditExpenseForm({ expense, friends, updateExpense, onFinished }: { expense: Expense, friends: Friend[], updateExpense: (expense: Expense) => void, onFinished: () => void }) {
  const { toast } = useToast();
  const { control, handleSubmit, formState: { errors }, watch, setValue } = useForm<z.infer<typeof expenseSchema>>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      description: expense.description,
      amount: expense.amount,
      paidBy: expense.paidBy,
      sharedWith: expense.sharedWith || friends.map(f => f.id)
    },
  });
  const sharedWith = watch('sharedWith', []);

  const onSubmit = (data: z.infer<typeof expenseSchema>) => {
    updateExpense({ ...expense, ...data });
    toast({
      title: "Expense Updated!",
      description: `${data.description} has been updated.`,
    });
    onFinished();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="edit-description">Description</Label>
        <Controller
          name="description"
          control={control}
          render={({ field }) => <Input id="edit-description" {...field} />}
        />
        {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="edit-amount">Amount (₱)</Label>
          <Controller
            name="amount"
            control={control}
            render={({ field }) => <Input id="edit-amount" type="number" step="0.01" {...field} />}
          />
          {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="edit-paidBy">Paid By</Label>
          <Controller
            name="paidBy"
            control={control}
            render={({ field }) => (
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <SelectTrigger id="edit-paidBy">
                  <SelectValue placeholder="Select a friend" />
                </SelectTrigger>
                <SelectContent>
                  {friends.map(friend => (
                    <SelectItem key={friend.id} value={friend.id}>
                      {friend.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.paidBy && <p className="text-sm text-destructive">{errors.paidBy.message}</p>}
        </div>
      </div>
      <div className="space-y-2">
        <Label>Shared with</Label>
        <div className="grid grid-cols-2 gap-2">
          {friends.map(friend => (
            <label key={friend.id} className="flex items-center gap-2 p-2 rounded-md hover:bg-accent/50 transition-colors">
              <Checkbox
                id={`edit-share-${friend.id}`}
                checked={sharedWith.includes(friend.id)}
                onCheckedChange={(checked) => {
                  const currentShared = sharedWith;
                  const newShared = checked
                    ? [...currentShared, friend.id]
                    : currentShared.filter(id => id !== friend.id);
                  setValue('sharedWith', newShared, { shouldValidate: true });
                }}
              />
              <span className="font-medium">{friend.name}</span>
            </label>
          ))}
        </div>
        {errors.sharedWith && <p className="text-sm text-destructive">{errors.sharedWith.message}</p>}
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit">Save Changes</Button>
      </DialogFooter>
    </form>
  )
}

export function ExpenseManager({ friends, expenses, addExpense, updateExpense, removeExpense, reset }: ExpenseManagerProps) {
  const { toast } = useToast();
  const { control, handleSubmit, reset: resetForm, formState: { errors }, watch, setValue } = useForm<z.infer<typeof expenseSchema>>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      description: '',
      amount: '' as any,
      paidBy: '',
      sharedWith: friends.map(f => f.id)
    },
  });
  
  const sharedWith = watch('sharedWith', friends.map(f => f.id));

  const onSubmit = (data: z.infer<typeof expenseSchema>) => {
    addExpense(data);
    toast({
      title: "Expense Added! 💖",
      description: `${data.description} for ₱${data.amount} has been added.`,
    });
    resetForm({
      description: '',
      amount: '' as any,
      paidBy: '',
      sharedWith: friends.map(f => f.id)
    });
  };

  const getFriendName = (id: string) => friends.find(f => f.id === id)?.name || 'A friend';

  const handleRemove = (id: string) => {
    removeExpense(id);
    toast({
        title: "Expense Removed",
        description: "The expense has been removed from the log.",
    });
  }
  
  const isAllSelected = sharedWith.length === friends.length;
  const toggleSelectAll = () => {
    const allFriendIds = friends.map(f => f.id);
    setValue('sharedWith', isAllSelected ? [] : allFriendIds, { shouldValidate: true });
  }

  const getSharedWithText = (expense: Expense) => {
    if (expense.sharedWith.length === friends.length) {
      return 'all';
    }
    return expense.sharedWith.map(id => getFriendName(id)).join(', ');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
      <div className="space-y-8">
        <Card className="shadow-lg animate-in fade-in-0 slide-in-from-bottom-5 duration-500">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CoinsIcon className="h-6 w-6 text-primary" />
              Add an Expense
            </CardTitle>
            <CardDescription>Log what you paid for. We'll do the math!</CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit(onSubmit)}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="description">What was it for?</Label>
                <Controller
                  name="description"
                  control={control}
                  render={({ field }) => <Input id="description" placeholder="e.g., Dinner, tickets, snacks" {...field} />}
                />
                {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="amount">Amount (₱)</Label>
                  <Controller
                    name="amount"
                    control={control}
                    render={({ field }) => <Input id="amount" type="number" placeholder="0.00" step="0.01" {...field} />}
                  />
                  {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="paidBy">Who paid?</Label>
                  <Controller
                    name="paidBy"
                    control={control}
                    render={({ field }) => (
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger id="paidBy">
                          <SelectValue placeholder="Select a friend" />
                        </SelectTrigger>
                        <SelectContent>
                          {friends.map(friend => (
                            <SelectItem key={friend.id} value={friend.id}>
                              {friend.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.paidBy && <p className="text-sm text-destructive">{errors.paidBy.message}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label>Shared with</Label>
                  <Button type="button" variant="link" size="sm" onClick={toggleSelectAll} className="p-0 h-auto">
                    {isAllSelected ? <Square className="mr-2" /> : <CheckSquare className="mr-2" />}
                    {isAllSelected ? "Deselect All" : "Select All"}
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2 p-2 rounded-md border">
                   <Controller
                    name="sharedWith"
                    control={control}
                    render={() => (
                      <>
                        {friends.map(friend => (
                          <label key={friend.id} className="flex items-center gap-2 p-2 rounded-md hover:bg-accent/50 transition-colors">
                            <Checkbox
                              id={`share-${friend.id}`}
                              checked={sharedWith.includes(friend.id)}
                              onCheckedChange={(checked) => {
                                const currentShared = sharedWith;
                                const newShared = checked
                                  ? [...currentShared, friend.id]
                                  : currentShared.filter(id => id !== friend.id);
                                setValue('sharedWith', newShared, { shouldValidate: true });
                              }}
                            />
                            <span className="font-medium">{friend.name}</span>
                          </label>
                        ))}
                      </>
                    )}
                  />
                </div>
                 {errors.sharedWith && <p className="text-sm text-destructive">{errors.sharedWith.message}</p>}
              </div>

            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full">Add Expense</Button>
            </CardFooter>
          </form>
        </Card>

        <Card className="shadow-lg animate-in fade-in-0 slide-in-from-bottom-5 duration-700">
          <CardHeader>
             <CardTitle className="flex items-center gap-2">
              <UsersIcon className="h-6 w-6 text-primary" />
              Expense Log
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              {expenses.length === 0 ? (
                <p className="text-center text-muted-foreground pt-10">No expenses added yet.</p>
              ) : (
                <ul className="space-y-3 pr-4">
                    {expenses.map((expense, i) => (
                      <motion.li 
                        key={expense.id}
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: i * 0.05 }}
                        className="flex justify-between items-center bg-accent/30 p-3 rounded-lg"
                      >
                          <div className="flex-1 overflow-hidden">
                              <p className="font-medium truncate">{expense.description}</p>
                              <p className="text-sm text-muted-foreground truncate">
                                Paid by {getFriendName(expense.paidBy)} for {getSharedWithText(expense)}
                              </p>
                          </div>
                          <div className="flex items-center gap-2 ml-4">
                            <p className="font-bold text-primary">₱{expense.amount.toFixed(2)}</p>
                            <div className="flex items-center gap-1">
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8">
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Edit Expense</DialogTitle>
                                            <DialogDescription>
                                                Update the details of your expense here.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <EditExpenseForm expense={expense} friends={friends} updateExpense={updateExpense} onFinished={() => {
                                          const closeButton = document.querySelector('[data-radix-dialog-close-button]');
                                          if (closeButton instanceof HTMLElement) closeButton.click();
                                        }} />
                                    </DialogContent>
                                </Dialog>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-destructive/20 hover:text-destructive">
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This action cannot be undone. This will permanently delete the expense from the log.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleRemove(expense.id)}>Delete</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                          </div>
                      </motion.li>
                    ))}
                </ul>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-lg sticky top-8 animate-in fade-in-0 slide-in-from-bottom-5 duration-900">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HandHeartIcon className="h-6 w-6 text-primary" />
            The Sweet Summary
          </CardTitle>
          <CardDescription>Here's the breakdown of who owes who.</CardDescription>
        </CardHeader>
        <CardContent>
          <SettlementSummary friends={friends} expenses={expenses} />
        </CardContent>
        <CardFooter className="flex-col">
          <Button onClick={reset} variant="destructive" className="w-full">Start Over</Button>
        </CardFooter>
      </Card>
    </div>
  );
}
