"use client";

import { useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";
import { User, Send, Search, Loader2, Megaphone, Clock, CheckCircle } from "lucide-react";
import { db } from "../../lib/firebase";
import { collection, addDoc, getDocs, query, limit, serverTimestamp, orderBy, where, writeBatch, doc } from "firebase/firestore";

export default function AdminMessagesPage() {
    const [users, setUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [messageContent, setMessageContent] = useState("");
    const [messageTitle, setMessageTitle] = useState("");
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [status, setStatus] = useState(null);
    const [tab, setTab] = useState("personal"); // personal | broadcast | history
    const [sentMessages, setSentMessages] = useState([]);
    const [broadcastTitle, setBroadcastTitle] = useState("");
    const [broadcastContent, setBroadcastContent] = useState("");

    useEffect(() => {
        fetchUsers();
        fetchSentMessages();
    }, []);

    const fetchUsers = async () => {
        try {
            const q = query(collection(db, "users"), limit(100));
            const snapshot = await getDocs(q);
            const usersList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setUsers(usersList);
        } catch (error) {
            console.error("Error fetching users:", error);
        } finally {
            setFetching(false);
        }
    };

    const fetchSentMessages = async () => {
        try {
            const q = query(
                collection(db, "notifications"),
                where("type", "==", "system"),
                orderBy("createdAt", "desc"),
                limit(50)
            );
            const snapshot = await getDocs(q);
            const msgs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            setSentMessages(msgs);
        } catch (error) {
            console.warn("Error fetching sent messages:", error);
            // Fallback sans orderBy
            try {
                const q = query(
                    collection(db, "notifications"),
                    where("type", "==", "system"),
                    limit(50)
                );
                const snapshot = await getDocs(q);
                const msgs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
                msgs.sort((a, b) => {
                    const da = a.createdAt?.toDate?.() || new Date(0);
                    const db2 = b.createdAt?.toDate?.() || new Date(0);
                    return db2 - da;
                });
                setSentMessages(msgs);
            } catch (_) { }
        }
    };

    const filteredUsers = users.filter(u =>
        (u.prenom?.toLowerCase() + " " + u.nom?.toLowerCase()).includes(searchTerm.toLowerCase()) ||
        (u.email?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
        (u.telephone || "").includes(searchTerm)
    );

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!selectedUser || !messageContent.trim()) return;

        setLoading(true);
        try {
            await addDoc(collection(db, "notifications"), {
                uid: selectedUser.id,
                type: "system",
                title: messageTitle.trim() || "Message de l'administration 🛡️",
                body: messageContent,
                read: false,
                createdAt: serverTimestamp(),
            });

            setStatus({ type: "success", text: `Message envoyé à ${selectedUser.prenom} ${selectedUser.nom} !` });
            setMessageContent("");
            setMessageTitle("");
            setSelectedUser(null);
            fetchSentMessages();
        } catch (error) {
            console.error(error);
            setStatus({ type: "error", text: "Erreur lors de l'envoi du message." });
        } finally {
            setLoading(false);
        }
    };

    const handleBroadcast = async (e) => {
        e.preventDefault();
        if (!broadcastContent.trim()) return;
        if (!confirm(`Envoyer ce message à TOUS les ${users.length} utilisateurs ?`)) return;

        setLoading(true);
        try {
            const batch = writeBatch(db);
            const notifCol = collection(db, "notifications");

            users.forEach(u => {
                const notifRef = doc(notifCol);
                batch.set(notifRef, {
                    uid: u.id,
                    type: "system",
                    title: broadcastTitle.trim() || "📢 Annonce TerangaJob",
                    body: broadcastContent,
                    read: false,
                    createdAt: serverTimestamp(),
                });
            });

            await batch.commit();
            setStatus({ type: "success", text: `Annonce envoyée à ${users.length} utilisateurs !` });
            setBroadcastTitle("");
            setBroadcastContent("");
            fetchSentMessages();
        } catch (error) {
            console.error(error);
            setStatus({ type: "error", text: "Erreur lors de l'envoi broadcast." });
        } finally {
            setLoading(false);
        }
    };

    const getUserName = (uid) => {
        const u = users.find(u => u.id === uid);
        return u ? `${u.prenom} ${u.nom}` : uid?.substring(0, 8) + "...";
    };

    const formatDate = (ts) => {
        if (!ts) return "—";
        const d = ts.toDate ? ts.toDate() : new Date(ts);
        return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    };

    const tabs = [
        { id: "personal", label: "Message Personnel", icon: Send },
        { id: "broadcast", label: "Annonce Globale", icon: Megaphone },
        { id: "history", label: "Historique", icon: Clock },
    ];

    return (
        <div className="min-h-screen bg-white">
            <Sidebar />
            <main className="ml-60 p-8">
                <header className="mb-8">
                    <h2 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
                        <Send className="text-[#0CB7F2]" /> Messages & Annonces
                    </h2>
                    <p className="text-slate-500 mt-2">Envoyez des messages personnels ou des annonces globales.</p>
                </header>

                {/* Onglets */}
                <div className="flex gap-2 mb-8">
                    {tabs.map(t => (
                        <button
                            key={t.id}
                            onClick={() => { setTab(t.id); setStatus(null); }}
                            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm transition-all ${tab === t.id
                                ? "bg-[#0CB7F2] text-white shadow-lg shadow-[#0CB7F2]/20"
                                : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                                }`}
                        >
                            <t.icon size={18} />
                            {t.label}
                        </button>
                    ))}
                </div>

                {status && (
                    <div className={`p-4 mb-6 rounded-xl text-sm font-medium ${status.type === "success" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
                        {status.text}
                    </div>
                )}

                {/* TAB: Message Personnel */}
                {tab === "personal" && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                            <h3 className="font-bold text-slate-800 mb-4">Sélectionner un utilisateur</h3>
                            <div className="relative mb-4">
                                <Search className="absolute left-3 top-3 text-slate-400 w-5 h-5" />
                                <input
                                    type="text"
                                    placeholder="Rechercher..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0CB7F2]"
                                />
                            </div>
                            <div className="space-y-1 max-h-[500px] overflow-y-auto pr-2">
                                {fetching ? (
                                    <div className="flex justify-center py-4"><Loader2 className="animate-spin text-[#0CB7F2]" /></div>
                                ) : filteredUsers.map(u => (
                                    <button
                                        key={u.id}
                                        onClick={() => setSelectedUser(u)}
                                        className={`w-full text-left p-3 rounded-xl transition-all flex items-center gap-3 ${selectedUser?.id === u.id ? "bg-[#0CB7F2] text-white" : "hover:bg-slate-50"}`}
                                    >
                                        <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${selectedUser?.id === u.id ? "bg-blue-400" : "bg-blue-50 text-[#0CB7F2]"}`}>
                                            {u.prenom?.[0] || "?"}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="font-semibold truncate">{u.prenom} {u.nom}</div>
                                            <div className={`text-xs truncate ${selectedUser?.id === u.id ? "text-blue-100" : "text-slate-400"}`}>
                                                {u.email || u.telephone || "—"}
                                            </div>
                                        </div>
                                        {u.isVerified && <CheckCircle size={14} className={selectedUser?.id === u.id ? "text-white" : "text-[#0CB7F2]"} />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
                            {selectedUser ? (
                                <form onSubmit={handleSendMessage} className="space-y-5">
                                    <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-2xl">
                                        <div className="w-12 h-12 bg-blue-100 text-[#0CB7F2] rounded-full flex items-center justify-center font-bold text-xl">
                                            {selectedUser.prenom?.[0]}
                                        </div>
                                        <div className="flex-1">
                                            <div className="font-bold text-slate-900">{selectedUser.prenom} {selectedUser.nom}</div>
                                            <div className="text-sm text-slate-500">{selectedUser.email || selectedUser.telephone}</div>
                                        </div>
                                        <button type="button" onClick={() => setSelectedUser(null)} className="text-slate-400 hover:text-slate-600 text-sm">✕</button>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Titre (optionnel)</label>
                                        <input
                                            type="text"
                                            value={messageTitle}
                                            onChange={(e) => setMessageTitle(e.target.value)}
                                            className="w-full p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0CB7F2]"
                                            placeholder="Message de l'administration 🛡️"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Message</label>
                                        <textarea
                                            value={messageContent}
                                            onChange={(e) => setMessageContent(e.target.value)}
                                            className="w-full p-4 h-40 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0CB7F2] resize-none"
                                            placeholder="Bonjour, nous avons une question..."
                                            required
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full bg-[#0CB7F2] text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#0AA8E0] transition-all disabled:opacity-50"
                                    >
                                        {loading ? <Loader2 className="animate-spin" /> : <Send size={20} />}
                                        Envoyer
                                    </button>
                                </form>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-slate-400 py-20">
                                    <User size={48} className="mb-4 opacity-20" />
                                    <p>Sélectionnez un utilisateur à gauche.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* TAB: Broadcast */}
                {tab === "broadcast" && (
                    <div className="max-w-2xl mx-auto">
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
                            <div className="flex items-center gap-3 mb-6 p-4 bg-amber-50 rounded-xl border border-amber-200">
                                <Megaphone className="text-amber-600" size={24} />
                                <div>
                                    <p className="font-bold text-amber-800">Annonce Globale</p>
                                    <p className="text-sm text-amber-600">Ce message sera envoyé à tous les {users.length} utilisateurs.</p>
                                </div>
                            </div>

                            <form onSubmit={handleBroadcast} className="space-y-5">
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-2">Titre de l'annonce</label>
                                    <input
                                        type="text"
                                        value={broadcastTitle}
                                        onChange={(e) => setBroadcastTitle(e.target.value)}
                                        className="w-full p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0CB7F2]"
                                        placeholder="📢 Nouvelle fonctionnalité !"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-2">Contenu</label>
                                    <textarea
                                        value={broadcastContent}
                                        onChange={(e) => setBroadcastContent(e.target.value)}
                                        className="w-full p-4 h-48 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0CB7F2] resize-none"
                                        placeholder="Chers utilisateurs, nous sommes heureux de vous annoncer..."
                                        required
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full bg-amber-500 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-amber-600 transition-all disabled:opacity-50"
                                >
                                    {loading ? <Loader2 className="animate-spin" /> : <Megaphone size={20} />}
                                    Envoyer à tous les utilisateurs
                                </button>
                            </form>
                        </div>
                    </div>
                )}

                {/* TAB: Historique */}
                {tab === "history" && (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100">
                        <div className="p-6 border-b border-slate-100">
                            <h3 className="font-bold text-slate-800">Messages envoyés récemment</h3>
                        </div>
                        <div className="divide-y divide-slate-100">
                            {sentMessages.length === 0 ? (
                                <div className="p-12 text-center text-slate-400">
                                    <Clock size={40} className="mx-auto mb-3 opacity-30" />
                                    <p>Aucun message envoyé pour l'instant.</p>
                                </div>
                            ) : sentMessages.map(msg => (
                                <div key={msg.id} className="p-5 hover:bg-slate-50 transition-colors">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="font-bold text-slate-800 text-sm">{msg.title}</span>
                                                {msg.read && <span className="text-xs bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full">Lu</span>}
                                                {!msg.read && <span className="text-xs bg-blue-50 text-[#0CB7F2] px-2 py-0.5 rounded-full">Non lu</span>}
                                            </div>
                                            <p className="text-sm text-slate-600 line-clamp-2">{msg.body}</p>
                                            <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
                                                <span>→ {getUserName(msg.uid)}</span>
                                                <span>{formatDate(msg.createdAt)}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
