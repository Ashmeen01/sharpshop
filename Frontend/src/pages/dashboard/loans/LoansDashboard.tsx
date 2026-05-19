import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { apiCall } from '@/lib/api';
import { Banknote, Users, AlertCircle, FileText, Plus } from 'lucide-react';
import BorrowersList from './BorrowersList';
import TransactionsList from './TransactionsList';

const LoansDashboard = () => {
  const { data: analytics, isLoading } = useQuery({
    queryKey: ['loan-analytics'],
    queryFn: () => apiCall('/loans/analytics/', 'GET')
  });

  if (isLoading) return <div>Loading Analytics...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary">Business Loans</h1>
          <p className="text-muted-foreground mt-1">Manage money lent out, staff advances, and repayments.</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Loaned Out</CardTitle>
            <Banknote className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₦{Number(analytics?.total_loaned || 0).toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Returned</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">₦{Number(analytics?.total_returned || 0).toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Balance</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">₦{Number(analytics?.pending_balance || 0).toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Borrowers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.active_borrowers || 0}</div>
            {analytics?.overdue_count > 0 && (
              <p className="text-xs text-red-500 mt-1 font-medium">{analytics.overdue_count} Overdue Loans!</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="transactions" className="space-y-4">
        <TabsList>
          <TabsTrigger value="transactions">Loan Transactions</TabsTrigger>
          <TabsTrigger value="borrowers">Borrowers</TabsTrigger>
        </TabsList>
        <TabsContent value="transactions" className="space-y-4">
          <TransactionsList />
        </TabsContent>
        <TabsContent value="borrowers" className="space-y-4">
          <BorrowersList />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default LoansDashboard;
