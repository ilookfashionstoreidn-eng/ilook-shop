import React, { useState, useEffect, useRef } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head } from '@inertiajs/react';
import { 
    Send, 
    MessageSquare, 
    Search, 
    ShoppingBag, 
    AlertCircle
} from 'lucide-react';
import axios from 'axios';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Badge } from '@/Components/ui/badge';
import { Card } from '@/Components/ui/card';
import { Skeleton } from '@/Components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/Components/ui/avatar';
import { cn } from '@/lib/utils';

export default function Chats() {
    const [users, setUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [loadingUsers, setLoadingUsers] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const messagesEndRef = useRef(null);

    const formatCurrency = (val) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(val);
    };

    // Fetch active chat users list
    const fetchUsers = (isFirstLoad = false) => {
        if (isFirstLoad) setLoadingUsers(true);
        axios.get('/admin/api/chats/users')
            .then(res => {
                if (res.data.success) {
                    setUsers(res.data.users);
                }
            })
            .catch(err => console.error('Error fetching chat users:', err))
            .finally(() => {
                if (isFirstLoad) setLoadingUsers(false);
            });
    };

    // Fetch messages for selected user
    const fetchMessages = (userId, isFirstLoad = false) => {
        if (isFirstLoad) setLoadingMessages(true);
        axios.get(`/api/chats/messages?user_id=${userId}`)
            .then(res => {
                if (res.data.success) {
                    setMessages(res.data.messages);
                }
            })
            .catch(err => console.error('Error fetching messages:', err))
            .finally(() => {
                if (isFirstLoad) setLoadingMessages(false);
            });
    };

    // Mark messages as read
    const markAsRead = (userId) => {
        axios.post('/api/chats/read', { sender_id: userId })
            .then(() => {
                // Update local users list to clear unread count
                setUsers(prev => prev.map(u => u.id === userId ? { ...u, unread_count: 0 } : u));
            })
            .catch(err => console.error('Error marking as read:', err));
    };

    // Select a user to chat with
    const handleSelectUser = (user) => {
        setSelectedUser(user);
        fetchMessages(user.id, true);
        markAsRead(user.id);
    };

    // Send a reply
    const handleSendMessage = (e) => {
        e.preventDefault();
        if (!newMessage.trim() || !selectedUser) return;

        // Check if there's an active product context in the conversation to attach
        // We can look at the last user message that has a product
        const lastProductMessage = [...messages]
            .reverse()
            .find(m => m.product_id && m.sender_id === selectedUser.id);
        
        const productId = lastProductMessage ? lastProductMessage.product_id : null;

        const payload = {
            message: newMessage,
            receiver_id: selectedUser.id,
            product_id: productId
        };

        axios.post('/api/chats/messages', payload)
            .then(res => {
                if (res.data.success) {
                    setMessages(prev => [...prev, res.data.message]);
                    setNewMessage('');
                    
                    // Update user's last message locally
                    setUsers(prev => prev.map(u => u.id === selectedUser.id 
                        ? { ...u, last_message: res.data.message.message, last_message_time: res.data.message.created_at }
                        : u
                    ));

                    // Scroll to bottom
                    setTimeout(() => {
                        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
                    }, 50);
                }
            })
            .catch(err => console.error('Error sending message:', err));
    };

    // Polling effect
    useEffect(() => {
        fetchUsers(true);

        const interval = setInterval(() => {
            fetchUsers();
            if (selectedUser) {
                fetchMessages(selectedUser.id);
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [selectedUser?.id]);

    // Scroll to bottom when messages list updates
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages.length]);

    // Filter users list based on search term
    const filteredUsers = users.filter(user => 
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Find if current conversation has a product context being discussed
    const currentProductContext = [...messages]
        .reverse()
        .find(m => m.product)?.product;


    return (
        <AdminLayout>
            <Head title="Chat Pembeli - Admin Panel" />

            <Card className="h-[calc(100vh-8rem)] flex overflow-hidden rounded-lg">
                {/* Left Pane: Users List */}
                <div className="w-80 border-r flex flex-col h-full bg-muted/30">
                    <div className="p-4 bg-card border-b">
                        <h2 className="text-base font-semibold text-foreground tracking-tight flex items-center gap-2">
                            <MessageSquare className="w-5 h-5 text-emerald-600" />
                            <span>Pesan Masuk</span>
                        </h2>
                        <div className="mt-3 relative">
                            <Input
                                type="text"
                                placeholder="Cari pembeli..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-9 text-xs"
                            />
                            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5" />
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto divide-y">
                        {loadingUsers ? (
                            <div className="p-4 space-y-4">
                                {[0, 1, 2].map((i) => (
                                    <div key={i} className="flex items-center gap-3">
                                        <Skeleton className="h-9 w-9 rounded-full" />
                                        <div className="flex-1 space-y-2">
                                            <Skeleton className="h-3 w-2/3" />
                                            <Skeleton className="h-3 w-1/2" />
                                        </div>
                                    </div>
                                ))}
                                <p className="pt-2 text-center text-xs text-muted-foreground">
                                    Memuat obrolan...
                                </p>
                            </div>
                        ) : filteredUsers.length === 0 ? (
                            <div className="p-8 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
                                <AlertCircle className="w-6 h-6 text-muted-foreground/50" />
                                <span>Tidak ada obrolan aktif.</span>
                            </div>
                        ) : (
                            filteredUsers.map(user => {
                                const isSelected = selectedUser?.id === user.id;
                                return (
                                    <button
                                        key={user.id}
                                        type="button"
                                        onClick={() => handleSelectUser(user)}
                                        className={cn(
                                            'w-full text-left p-4 transition-colors flex items-start gap-3 border-l-2 focus-visible:outline-none focus-visible:bg-accent',
                                            isSelected 
                                                ? 'bg-card border-l-emerald-600 shadow-sm' 
                                                : 'hover:bg-accent/60 border-l-transparent'
                                        )}
                                    >
                                        <Avatar className="h-9 w-9">
                                            <AvatarFallback className="bg-emerald-500/10 font-bold text-emerald-700 uppercase">
                                                {user.name[0]}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-baseline mb-1">
                                                <h4 className="text-xs font-semibold text-foreground truncate pr-2">
                                                    {user.name}
                                                </h4>
                                                {user.last_message_time && (
                                                    <span className="text-[9px] text-muted-foreground">
                                                        {new Date(user.last_message_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[10px] text-muted-foreground truncate mb-1">{user.email}</p>
                                            <p className={cn('text-xs truncate', user.unread_count > 0 ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
                                                {user.last_message || 'Mulai obrolan...'}
                                            </p>
                                        </div>
                                        {user.unread_count > 0 && (
                                            <Badge variant="destructive" className="h-5 min-w-5 px-1.5 justify-center rounded-full text-[10px] flex-shrink-0 animate-pulse">
                                                {user.unread_count}
                                            </Badge>
                                        )}
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Right Pane: Chat Window */}
                <div className="flex-1 flex flex-col h-full bg-card">
                    {selectedUser ? (
                        <>
                            {/* Chat Header */}
                            <div className="p-4 border-b flex items-center justify-between bg-card">
                                <div className="flex items-center gap-3">
                                    <Avatar>
                                        <AvatarFallback className="bg-emerald-500 text-white font-bold text-base uppercase">
                                            {selectedUser.name[0]}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">{selectedUser.name}</h3>
                                        <p className="text-[10px] text-muted-foreground font-medium">{selectedUser.email}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Chat Content Body */}
                            <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
                                {/* Messages List */}
                                <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-muted/40 flex flex-col">
                                    {loadingMessages ? (
                                        <div className="flex-1 flex items-center justify-center text-xs text-muted-foreground">
                                            Memuat riwayat pesan...
                                        </div>
                                    ) : messages.length === 0 ? (
                                        <div className="flex-1 flex items-center justify-center text-xs text-muted-foreground">
                                            Tidak ada pesan dalam obrolan ini.
                                        </div>
                                    ) : (
                                        messages.map((msg) => {
                                            const isMe = msg.sender_id !== selectedUser.id;
                                            return (
                                                <div
                                                    key={msg.id}
                                                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                                                >
                                                    {/* Display product card right above user's message if associated */}
                                                    {msg.product && (
                                                        <div className="mb-1.5 max-w-[70%] bg-card border rounded-lg p-2.5 shadow-sm flex items-center gap-3">
                                                            <img
                                                                src={msg.product.images && msg.product.images[0] ? msg.product.images[0] : 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800'}
                                                                alt={msg.product.name}
                                                                className="w-10 h-10 object-cover border rounded-sm flex-shrink-0"
                                                            />
                                                            <div className="min-w-0">
                                                                <span className="text-[8px] font-bold text-emerald-600 tracking-wider uppercase block">Tanya Produk:</span>
                                                                <h5 className="text-[11px] font-semibold text-foreground truncate leading-tight">{msg.product.name}</h5>
                                                                <p className="text-[10px] font-semibold text-foreground mt-0.5">{formatCurrency(msg.product.base_price)}</p>
                                                            </div>
                                                        </div>
                                                    )}
                                                    <div
                                                        className={cn(
                                                            'max-w-[70%] rounded-xl px-4 py-2.5 text-xs leading-relaxed',
                                                            isMe
                                                                ? 'bg-emerald-600 text-white rounded-tr-none'
                                                                : 'bg-card text-foreground border rounded-tl-none'
                                                        )}
                                                    >
                                                        {msg.message}
                                                    </div>
                                                    <span className="text-[9px] text-muted-foreground mt-1 uppercase tracking-wider">
                                                        {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                            );
                                        })
                                    )}
                                    <div ref={messagesEndRef} />
                                </div>

                                {/* Sidebar Context: Product Info Panel */}
                                {currentProductContext && (
                                    <div className="w-full md:w-60 border-t md:border-t-0 md:border-l bg-card p-4 flex flex-col justify-start">
                                        <h4 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-3">Produk Yang Ditanyakan</h4>
                                        <div className="border p-3 rounded-lg bg-muted/40 flex flex-col items-center text-center">
                                            <div className="w-32 aspect-[3/4] bg-muted overflow-hidden mb-3 border rounded-sm">
                                                <img 
                                                    src={currentProductContext.images && currentProductContext.images[0] ? currentProductContext.images[0] : 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800'} 
                                                    alt={currentProductContext.name} 
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                            <h5 className="text-xs font-semibold text-foreground leading-snug line-clamp-2 px-1">
                                                {currentProductContext.name}
                                            </h5>
                                            <p className="text-xs font-bold text-emerald-600 mt-1">
                                                {formatCurrency(currentProductContext.base_price)}
                                            </p>
                                            <p className="text-[10px] text-muted-foreground mt-0.5">SKU: {currentProductContext.sku || 'N/A'}</p>
                                            <Button asChild size="sm" className="mt-4 w-full text-xs">
                                                <a 
                                                    href={`/product/${currentProductContext.slug}`} 
                                                    target="_blank" 
                                                    rel="noreferrer"
                                                >
                                                    <ShoppingBag className="w-3.5 h-3.5" />
                                                    <span>Lihat Produk</span>
                                                </a>
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Reply Input Area */}
                            <form onSubmit={handleSendMessage} className="p-4 border-t bg-card flex gap-3">
                                <Input
                                    type="text"
                                    value={newMessage}
                                    onChange={(e) => setNewMessage(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            handleSendMessage(e);
                                        }
                                    }}
                                    placeholder={`Kirim balasan ke ${selectedUser.name}...`}
                                    className="flex-1 text-xs"
                                />
                                <Button
                                    type="submit"
                                    variant="success"
                                    className="flex-shrink-0"
                                >
                                    <Send className="w-3.5 h-3.5" />
                                    <span>Kirim</span>
                                </Button>
                            </form>
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-muted/40">
                            <MessageSquare className="w-12 h-12 text-muted-foreground/40 mb-4 animate-bounce" />
                            <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">Mulai Percakapan</h3>
                            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                                Pilih pembeli dari panel kiri untuk membalas pesan dan melihat detail produk yang ditanyakan.
                            </p>
                        </div>
                    )}
                </div>
            </Card>
        </AdminLayout>
    );
}
