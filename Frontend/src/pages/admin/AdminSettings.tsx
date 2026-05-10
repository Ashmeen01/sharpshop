import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';

export default function AdminSettings() {
  const { toast } = useToast();
  const [settings, setSettings] = useState({
    platformName: 'SharpShop',
    platformEmail: 'admin@sharpshop-sales.com',
    supportWhatsapp: '2348001234567',
    platformFee: '3',
    allowNewSignups: true,
    requireApproval: false,
    maintenanceMode: false,
    announcement: '',
  });

  const handleSave = () => {
    toast({
      title: 'Settings saved',
      description: 'Platform settings have been updated.',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-medium">Platform Settings</h2>
        <p className="text-muted-foreground">Configure global platform settings.</p>
      </div>

      {/* General Settings */}
      <Card>
        <CardHeader>
          <CardTitle>General</CardTitle>
          <CardDescription>Basic platform information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="platformName">Platform Name</Label>
              <Input
                id="platformName"
                value={settings.platformName}
                onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="platformEmail">Contact Email</Label>
              <Input
                id="platformEmail"
                type="email"
                value={settings.platformEmail}
                onChange={(e) => setSettings({ ...settings, platformEmail: e.target.value })}
              />
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="supportWhatsapp">Support WhatsApp</Label>
              <Input
                id="supportWhatsapp"
                value={settings.supportWhatsapp}
                onChange={(e) => setSettings({ ...settings, supportWhatsapp: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="platformFee">Platform Fee (%)</Label>
              <Input
                id="platformFee"
                type="number"
                value={settings.platformFee}
                onChange={(e) => setSettings({ ...settings, platformFee: e.target.value })}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Access Control */}
      <Card>
        <CardHeader>
          <CardTitle>Access Control</CardTitle>
          <CardDescription>Manage user signups and approvals</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Allow New Signups</p>
              <p className="text-sm text-muted-foreground">Allow new vendors to register</p>
            </div>
            <Switch
              checked={settings.allowNewSignups}
              onCheckedChange={(checked) => setSettings({ ...settings, allowNewSignups: checked })}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Require Shop Approval</p>
              <p className="text-sm text-muted-foreground">New shops need admin approval</p>
            </div>
            <Switch
              checked={settings.requireApproval}
              onCheckedChange={(checked) => setSettings({ ...settings, requireApproval: checked })}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Maintenance Mode</p>
              <p className="text-sm text-muted-foreground">Temporarily disable the platform</p>
            </div>
            <Switch
              checked={settings.maintenanceMode}
              onCheckedChange={(checked) => setSettings({ ...settings, maintenanceMode: checked })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Announcement */}
      <Card>
        <CardHeader>
          <CardTitle>Platform Announcement</CardTitle>
          <CardDescription>Display a banner message to all users</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="Enter announcement message (leave empty to hide)"
            value={settings.announcement}
            onChange={(e) => setSettings({ ...settings, announcement: e.target.value })}
            rows={3}
          />
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} size="lg">
          Save Settings
        </Button>
      </div>
    </div>
  );
}
