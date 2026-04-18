import { useState } from 'react';
import { 
  Search, 
  Send, 
  Paperclip, 
  Smile, 
  MoreVertical, 
  Phone, 
  Video, 
  Circle,
  Users,
  Image as ImageIcon,
  CheckCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';

interface Message {
  id: number;
  sender: 'me' | 'other';
  text: string;
  time: string;
  status?: 'sent' | 'delivered' | 'read';
}

interface Contact {
  id: number;
  name: string;
  avatar: string;
  lastMessage: string;
  time: string;
  unread: number;
  online: boolean;
}

const mockContacts: Contact[] = [
  { id: 1, name: 'Alice Johnson', avatar: '', lastMessage: 'Is the product still available?', time: '12:45 PM', unread: 2, online: true },
  { id: 2, name: 'Bob Smith', avatar: '', lastMessage: 'Thank you for the quick delivery!', time: 'Yesterday', unread: 0, online: false },
  { id: 3, name: 'Charlie Davis', avatar: '', lastMessage: 'Can I get a discount for bulk orders?', time: 'Monday', unread: 0, online: true },
  { id: 4, name: 'Diana Prince', avatar: '', lastMessage: 'The quality is amazing, highly recommended.', time: '2 days ago', unread: 0, online: false },
  { id: 5, name: 'Edward Norton', avatar: '', lastMessage: 'I need to change my shipping address.', time: '1 week ago', unread: 0, online: false },
];

const mockMessages: Message[] = [
  { id: 1, sender: 'other', text: 'Hello! I saw your shop on SharpShop.', time: '10:00 AM' },
  { id: 2, sender: 'other', text: 'Is the "Premium Leather Bag" still in stock?', time: '10:01 AM' },
  { id: 3, sender: 'me', text: 'Hi! Yes, it is. We have 5 units left.', time: '10:05 AM', status: 'read' },
  { id: 4, sender: 'other', text: 'Great! Do you offer same-day delivery in Lagos?', time: '10:07 AM' },
  { id: 5, sender: 'me', text: 'Absolutely. If you order before 2 PM, we can deliver it today.', time: '10:10 AM', status: 'delivered' },
];

export default function Chats() {
  const [activeContact, setActiveContact] = useState<Contact>(mockContacts[0]);
  const [messages, setMessages] = useState<Message[]>(mockMessages);
  const [newMessage, setNewMessage] = useState('');

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;
    
    const msg: Message = {
      id: Date.now(),
      sender: 'me',
      text: newMessage,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'sent'
    };
    
    setMessages([...messages, msg]);
    setNewMessage('');
  };

  return (
    <div className="h-[calc(100vh-160px)] flex gap-6 animate-in fade-in duration-500">
      {/* Contact List */}
      <div className="w-80 lg:w-96 bg-white rounded-3xl border border-border/50 shadow-sm flex flex-col overflow-hidden">
        <div className="p-6 border-b border-border/50 bg-slate-50/30">
          <h2 className="text-xl font-black text-primary mb-4">Messages</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search contacts..." 
              className="pl-10 bg-white border-border/50 rounded-xl"
            />
          </div>
        </div>
        
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {mockContacts.map((contact) => (
              <div 
                key={contact.id}
                onClick={() => setActiveContact(contact)}
                className={`flex items-center gap-4 p-4 rounded-2xl cursor-pointer transition-all duration-200 group ${
                  activeContact.id === contact.id 
                    ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                    : 'hover:bg-slate-50'
                }`}
              >
                <div className="relative">
                  <Avatar className="h-12 w-12 border-2 border-white/20">
                    <AvatarFallback className={activeContact.id === contact.id ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary font-bold'}>
                      {contact.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  {contact.online && (
                    <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <p className="font-bold truncate">{contact.name}</p>
                    <span className={`text-[10px] uppercase font-bold tracking-wider ${activeContact.id === contact.id ? 'text-white/70' : 'text-slate-400'}`}>
                      {contact.time}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className={`text-sm truncate ${activeContact.id === contact.id ? 'text-white/80' : 'text-slate-500 font-medium'}`}>
                      {contact.lastMessage}
                    </p>
                    {contact.unread > 0 && activeContact.id !== contact.id && (
                      <Badge className="bg-primary text-white border-none h-5 w-5 rounded-full flex items-center justify-center p-0 text-[10px] font-black">
                        {contact.unread}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Conversation Area */}
      <div className="flex-1 bg-white rounded-3xl border border-border/50 shadow-sm flex flex-col overflow-hidden relative">
        {/* Chat Header */}
        <div className="p-4 lg:p-6 border-b border-border/50 flex items-center justify-between bg-slate-50/30">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar className="h-12 w-12 ring-2 ring-primary/10">
                <AvatarFallback className="bg-primary/10 text-primary font-bold">
                  {activeContact.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              {activeContact.online && (
                <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full" />
              )}
            </div>
            <div>
              <p className="font-black text-primary leading-tight">{activeContact.name}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                {activeContact.online ? 'Active Now' : 'Offline'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="text-slate-400 hover:text-primary hover:bg-primary/5">
              <Phone className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" className="text-slate-400 hover:text-primary hover:bg-primary/5">
              <Video className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" className="text-slate-400 hover:text-primary hover:bg-primary/5">
              <MoreVertical className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-6">
          <div className="space-y-6">
            <div className="flex justify-center">
              <Badge variant="outline" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50 border-none px-4 py-1">
                Today, October 24
              </Badge>
            </div>
            
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={`flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[70%] space-y-1 ${msg.sender === 'me' ? 'items-end' : 'items-start'}`}>
                  <div className={`p-4 rounded-2xl text-sm font-medium shadow-sm ${
                    msg.sender === 'me' 
                      ? 'bg-primary text-white rounded-tr-none' 
                      : 'bg-slate-100 text-slate-800 rounded-tl-none'
                  }`}>
                    {msg.text}
                  </div>
                  <div className="flex items-center gap-1.5 px-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{msg.time}</span>
                    {msg.sender === 'me' && (
                      <CheckCheck className={`h-3.5 w-3.5 ${msg.status === 'read' ? 'text-primary' : 'text-slate-300'}`} />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        {/* Message Input */}
        <div className="p-6 border-t border-border/50 bg-slate-50/30">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="text-slate-400 hover:text-primary hover:bg-primary/5">
                <Paperclip className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" className="text-slate-400 hover:text-primary hover:bg-primary/5">
                <ImageIcon className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" className="text-slate-400 hover:text-primary hover:bg-primary/5">
                <Smile className="h-5 w-5" />
              </Button>
            </div>
            
            <div className="flex-1 relative">
              <Input 
                placeholder="Type your message here..." 
                className="h-12 bg-white border-border/50 rounded-2xl pr-12 font-medium"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              />
              <Button 
                size="icon" 
                className="absolute right-1 top-1 h-10 w-10 bg-primary hover:bg-primary/90 rounded-xl shadow-lg shadow-primary/20"
                onClick={handleSendMessage}
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
