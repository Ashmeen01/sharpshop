import { useState, useRef, useEffect, KeyboardEvent, ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Send, MessageSquare, User, Bot, Paperclip, Smile, Search, X } from 'lucide-react';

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
  avatar?: string;
  lastMessage: string;
  time: string;
  unread: number;
  online: boolean;
}

const SAMPLE_CONTACTS: Contact[] = [
  { id: 1, name: 'Support Team', avatar: '', lastMessage: 'How can we help you?', time: '9:41 AM', unread: 2, online: true },
  { id: 2, name: 'Supplier - Alabi Stores', avatar: '', lastMessage: 'Order dispatched', time: 'Yesterday', unread: 0, online: false },
  { id: 3, name: 'Delivery Agent', avatar: '', lastMessage: 'Package en route', time: 'Mon', unread: 1, online: true },
];

const SAMPLE_MESSAGES: Record<number, Message[]> = {
  1: [
    { id: 1, sender: 'other', text: 'Hello! Welcome to SharpShop support. How can we help you today?', time: '9:40 AM' },
    { id: 2, sender: 'me', text: 'Hi, I have a question about my recent order.', time: '9:41 AM', status: 'read' },
    { id: 3, sender: 'other', text: 'Sure, please go ahead! We are happy to assist.', time: '9:41 AM' },
  ],
  2: [
    { id: 1, sender: 'other', text: 'Your order has been packed and dispatched.', time: 'Yesterday 3:10 PM' },
    { id: 2, sender: 'me', text: 'Great, thanks for the update!', time: 'Yesterday 3:15 PM', status: 'read' },
  ],
  3: [
    { id: 1, sender: 'other', text: 'Package is en route. ETA: 2 hours.', time: 'Mon 11:00 AM' },
  ],
};

export default function Chats() {
  const [contacts] = useState<Contact[]>(SAMPLE_CONTACTS);
  const [activeContact, setActiveContact] = useState<Contact | null>(SAMPLE_CONTACTS[0]);
  const [messages, setMessages] = useState<Record<number, Message[]>>(SAMPLE_MESSAGES);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeContact, messages]);

  const handleSend = () => {
    if (!inputText.trim() || !activeContact) return;
    const newMsg: Message = {
      id: Date.now(),
      sender: 'me',
      text: inputText.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'sent',
    };
    setMessages(prev => ({
      ...prev,
      [activeContact.id]: [...(prev[activeContact.id] || []), newMsg],
    }));
    setInputText('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);
  };

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const filteredContacts = contacts.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeMessages = activeContact ? (messages[activeContact.id] || []) : [];

  const getInitials = (name: string) =>
    name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="flex h-[calc(100vh-80px)] max-h-[820px] bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">

      {/* ── SIDEBAR ─────────────────────────────────── */}
      <aside className="w-[300px] min-w-[260px] flex flex-col border-r border-slate-100 bg-slate-50/40">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            <span className="text-sm font-bold text-slate-800 tracking-tight">Messages</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full hover:bg-slate-100"
            onClick={() => setShowSearch(v => !v)}
          >
            {showSearch ? <X className="h-4 w-4 text-slate-400" /> : <Search className="h-4 w-4 text-slate-400" />}
          </Button>
        </div>

        {/* Search bar */}
        {showSearch && (
          <div className="px-4 py-2 border-b border-slate-100 bg-white">
            <Input
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="h-8 text-xs rounded-lg bg-slate-50 border-slate-200 focus-visible:ring-primary/20"
            />
          </div>
        )}

        {/* Contact list */}
        <ScrollArea className="flex-1">
          <div className="py-2 px-2 space-y-0.5">
            {filteredContacts.map(contact => (
              <button
                key={contact.id}
                onClick={() => setActiveContact(contact)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all text-left group ${
                  activeContact?.id === contact.id
                    ? 'bg-primary/5 border border-primary/10'
                    : 'hover:bg-white border border-transparent'
                }`}
              >
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={contact.avatar} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                      {getInitials(contact.name)}
                    </AvatarFallback>
                  </Avatar>
                  {contact.online && (
                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 bg-emerald-400 rounded-full border-2 border-white" />
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-800 truncate">{contact.name}</span>
                    <span className="text-[10px] text-slate-400 flex-shrink-0">{contact.time}</span>
                  </div>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="text-[11px] text-slate-400 truncate">{contact.lastMessage}</span>
                    {contact.unread > 0 && (
                      <Badge className="h-4 w-4 p-0 flex items-center justify-center rounded-full text-[9px] bg-primary text-white flex-shrink-0">
                        {contact.unread}
                      </Badge>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </ScrollArea>
      </aside>

      {/* ── CHAT AREA ───────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {activeContact ? (
          <>
            {/* Chat Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={activeContact.avatar} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                      {getInitials(activeContact.name)}
                    </AvatarFallback>
                  </Avatar>
                  {activeContact.online && (
                    <span className="absolute bottom-0 right-0 h-2 w-2 bg-emerald-400 rounded-full border-2 border-white" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800">{activeContact.name}</p>
                  <p className="text-[11px] text-slate-400">
                    {activeContact.online ? 'Online' : 'Offline'}
                  </p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 bg-slate-50/20">
              <div ref={scrollRef} className="flex flex-col gap-3 px-6 py-5">
                {activeMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-48 gap-3">
                    <MessageSquare className="h-10 w-10 text-slate-200" />
                    <p className="text-xs text-slate-300 font-medium uppercase tracking-widest">No messages yet</p>
                  </div>
                ) : (
                  activeMessages.map(msg => (
                    <div
                      key={msg.id}
                      className={`flex gap-2 ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}`}
                    >
                      {msg.sender === 'other' && (
                        <Avatar className="h-7 w-7 flex-shrink-0 mt-1">
                          <AvatarFallback className="bg-slate-200 text-slate-500 text-[10px]">
                            {activeContact ? getInitials(activeContact.name) : <Bot className="h-3 w-3" />}
                          </AvatarFallback>
                        </Avatar>
                      )}
                      <div className={`max-w-[65%] flex flex-col gap-1 ${msg.sender === 'me' ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`px-4 py-2.5 rounded-2xl text-xs leading-relaxed ${
                            msg.sender === 'me'
                              ? 'bg-primary text-white rounded-tr-sm shadow-md shadow-primary/20'
                              : 'bg-white text-slate-700 rounded-tl-sm shadow-sm border border-slate-100'
                          }`}
                        >
                          {msg.text}
                        </div>
                        <span className="text-[10px] text-slate-400 px-1">{msg.time}</span>
                      </div>
                      {msg.sender === 'me' && (
                        <Avatar className="h-7 w-7 flex-shrink-0 mt-1">
                          <AvatarFallback className="bg-primary/10 text-primary text-[10px]">
                            <User className="h-3 w-3" />
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>

            {/* Input Bar */}
            <div className="px-5 py-4 border-t border-slate-100 bg-white flex items-center gap-3">
              <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex-shrink-0">
                <Paperclip className="h-4 w-4" />
              </Button>
              <div className="flex-1 relative">
                <Input
                  placeholder="Type a message..."
                  value={inputText}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  className="h-10 pr-10 rounded-xl bg-slate-50 border-slate-200 text-sm focus-visible:ring-primary/20 placeholder:text-slate-300"
                />
                <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full text-slate-300 hover:text-slate-500">
                  <Smile className="h-4 w-4" />
                </Button>
              </div>
              <Button
                onClick={handleSend}
                disabled={!inputText.trim()}
                className="h-10 w-10 rounded-full bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 flex-shrink-0 p-0"
              >
                <Send className="h-4 w-4 text-white" />
              </Button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
            <div className="h-16 w-16 rounded-2xl bg-primary/5 flex items-center justify-center">
              <MessageSquare className="h-8 w-8 text-primary/30" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-600">Select a conversation</p>
              <p className="text-xs text-slate-400 mt-1">Choose from the list on the left to start chatting</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
