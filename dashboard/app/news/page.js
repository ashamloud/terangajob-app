"use client";

import { useState } from "react";
import Sidebar from "../../components/Sidebar";
import { Megaphone, Send, Loader2 } from "lucide-react";
import { db } from "../../lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

export default function NewsPage() {
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);

    const handleSendNews = async (e) => {
        e.preventDefault();
        if (!title.trim() || !content.trim()) return;

        setLoading(true);
        try {
            // 1. Enregistrer dans la collection 'announcements'
            await addDoc(collection(db, "announcements"), {
                title,
                content,
                type: "news",
                createdAt: serverTimestamp(),
            });

            // 2. Envoyer une notification système à tous (simulation simplifié ici)
            // Dans un vrai projet, un trigger Cloud Function enverrait le push
            await addDoc(collection(db, "notifications"), {
                userId: "all",
                type: "news",
                title: title,
                body: content,
                readCount: 0,
                createdAt: serverTimestamp(),
            });

            setMessage({ type: "success", text: "Annonce envoyée avec succès à tous les utilisateurs !" });
            setTitle("");
            setContent("");
        } catch (error) {
            console.error(error);
            setMessage({ type: "error", text: "Erreur lors de l'envoi de l'annonce." });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-white">
            <Sidebar />

            <main className="ml-60 p-8">
                <header className="mb-10">
                    <h2 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
                        <Megaphone className="text-[#0CB7F2]" /> News & Annonces
                    </h2>
                    <p className="text-slate-500 mt-2">Envoyez des mises à jour ou des actualités à tous les utilisateurs.</p>
                </header>

                <div className="max-w-2xl bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                    {message && (
                        <div className={`p-4 mb-6 rounded-xl text-sm font-medium ${message.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                            }`}>
                            {message.text}
                        </div>
                    )}

                    <form onSubmit={handleSendNews} className="space-y-6">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Titre de l'annonce</label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="w-full p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0CB7F2]"
                                placeholder="Nouvelle mise à jour disponible !"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Contenu du message</label>
                            <textarea
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                className="w-full p-3 h-40 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0CB7F2]"
                                placeholder="Décrivez les nouveautés ici..."
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-[#0CB7F2] text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#0AA8E0] transition-all disabled:opacity-50"
                        >
                            {loading ? <Loader2 className="animate-spin" /> : <Send size={20} />}
                            Envoyer aux utilisateurs
                        </button>
                    </form>
                </div>
            </main>
        </div>
    );
}
