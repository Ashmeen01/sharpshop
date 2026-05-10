import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Clock, RefreshCcw, Landmark, Verified } from 'lucide-react';

export default function PendingVerification({ onUpdate }: { onUpdate: () => void }) {
    return (
        <div className="min-h-screen bg-secondary/30 py-12 px-4 flex flex-col items-center justify-center font-outfit">
            <Card className="max-w-md w-full animate-in zoom-in-95 duration-500">
                <CardHeader className="text-center bg-primary/5 border-b">
                    <div className="mx-auto bg-amber-500/10 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                        <Clock className="w-8 h-8 text-amber-500" />
                    </div>
                    <CardTitle className="text-2xl">Pending Verification</CardTitle>
                    <CardDescription>We have carefully received your subscription request.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                    <div className="bg-muted px-4 py-3 rounded-lg flex gap-3 text-sm text-muted-foreground border">
                        <Verified className="w-5 h-5 text-primary shrink-0" />
                        <p>To finalize activating your Vendor Shop, please proceed to make a bank transfer to our official partner account below.</p>
                    </div>

                    <div className="space-y-3">
                        <h3 className="font-medium text-sm uppercase tracking-widest text-muted-foreground">Official Bank Details</h3>
                        <div className="border rounded-xl p-4 bg-background space-y-4">
                            <div className="flex justify-between items-center border-b pb-3">
                                <span className="text-sm text-muted-foreground">Bank Name</span>
                                <span className="font-medium flex items-center gap-2"><Landmark className="w-4 h-4"/> Jaiz Bank</span>
                            </div>
                            <div className="flex justify-between items-center border-b pb-3">
                                <span className="text-sm text-muted-foreground">Account Name</span>
                                <span className="font-medium">Umar Farouq</span>
                            </div>
                            <div className="flex justify-between items-center border-b pb-3">
                                <span className="text-sm text-muted-foreground">Branch</span>
                                <span className="font-medium">Katsina Branch</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-muted-foreground">Account Number</span>
                                <span className="text-xl font-medium text-primary tracking-widest">0123456789</span>
                            </div>
                        </div>
                    </div>

                    <div className="text-center text-sm text-muted-foreground pt-2">
                        After payment, our admin will verify your transaction shortly and your dashboard will immediately unlock!
                    </div>

                    <Button variant="outline" className="w-full gap-2 mt-4" onClick={onUpdate}>
                        <RefreshCcw className="w-4 h-4" /> Check Status
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
