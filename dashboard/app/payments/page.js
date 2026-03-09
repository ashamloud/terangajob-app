'use client';

import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import {
    collection,
    query,
    where,
    getDocs,
    doc,
    updateDoc,
    increment,
    runTransaction,
    orderBy
} from 'firebase/firestore';
import { Check, X, Eye, Clock, User, CreditCard, ExternalLink } from 'lucide-react';
import Sidebar from '../../components/Sidebar';

export default function PaymentsPage() {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedReceipt, setSelectedReceipt] = useState(null);

    useEffect(() => {
        fetchPendingPayments();
    }, []);

    const fetchPendingPayments = async () => {
        setLoading(true);
        try {
            const q = query(
                collection(db, 'transactions'),
                where('method', '==', 'manual'),
                where('status', '==', 'pending'),
                orderBy('createdAt', 'desc')
            );
            const snapshot = await getDocs(q);
            const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            setTransactions(docs);
        } catch (error) {
            console.error('Error fetching payments:', error);
            alert('Erreur lors du chargement des paiements');
        }
        setLoading(false);
    };

    const handleApprove = async (tx) => {
        if (!confirm(`Confirmer la recharge de ${tx.amount} FCFA pour cet utilisateur ?`)) return;

        try {
            await runTransaction(db, async (transaction) => {
                const txRef = doc(db, 'transactions', tx.id);
                const userRef = doc(db, 'users', tx.uid);

                transaction.update(txRef, {
                    status: 'completed',
                    validatedAt: new Date()
                });

                transaction.update(userRef, {
                    walletBalance: increment(tx.amount)
                });
            });

            alert('Paiement validé et solde mis à jour');
            fetchPendingPayments();
        } catch (error) {
            console.error('Error approving payment:', error);
            alert('Erreur lors de la validation');
        }
    };

    const handleReject = async (id) => {
        if (!confirm('Rejeter cette demande de paiement ?')) return;

        try {
            await updateDoc(doc(db, 'transactions', id), {
                status: 'rejected',
                rejectedAt: new Date()
            });
            alert('Paiement rejeté');
            fetchPendingPayments();
        } catch (error) {
            alert('Erreur lors du rejet');
        }
    };

    return (
        <div className="min-h-screen bg-white">
            <Sidebar />
            <main className="ml-60 p-8">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">Validation des Paiements</h1>
                        <p className="text-gray-500">Gérez les recharges manuelles via Wave / Orange Money</p>
                    </div>
                    <div className="bg-orange-100 text-orange-700 px-4 py-2 rounded-lg flex items-center gap-2">
                        <Clock size={20} />
                        <span className="font-semibold">{transactions.length} en attente</span>
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
                    </div>
                ) : transactions.length === 0 ? (
                    <div className="bg-white rounded-xl shadow-sm p-12 text-center border border-gray-100">
                        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Check className="text-gray-300" size={32} />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900">Tout est à jour</h3>
                        <p className="text-gray-500">Aucune demande de paiement en attente de validation.</p>
                    </div>
                ) : (
                    <div className="grid gap-6 overflow-x-auto">
                        {transactions.map((tx) => (
                            <div key={tx.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col md:flex-row">
                                <div className="p-6 flex-1">
                                    <div className="flex items-start justify-between mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-orange-50 rounded-full flex items-center justify-center">
                                                <User className="text-orange-600" size={20} />
                                            </div>
                                            <div>
                                                <p className="text-sm text-gray-500">Utilisateur ID</p>
                                                <p className="font-mono text-sm font-semibold">{tx.uid}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm text-gray-500">Montant</p>
                                            <p className="text-xl font-bold text-orange-600">{tx.amount.toLocaleString()} FCFA</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 text-sm mb-6">
                                        <div className="flex items-center gap-2 text-gray-600">
                                            <Clock size={16} />
                                            <span>{tx.createdAt?.toDate ? tx.createdAt.toDate().toLocaleString() : 'Date inconnue'}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-gray-600">
                                            <CreditCard size={16} />
                                            <span className="capitalize">{tx.method}</span>
                                        </div>
                                    </div>

                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => handleApprove(tx)}
                                            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors"
                                        >
                                            <Check size={18} /> Valider
                                        </button>
                                        <button
                                            onClick={() => handleReject(tx.id)}
                                            className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 py-2 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors"
                                        >
                                            <X size={18} /> Rejeter
                                        </button>
                                    </div>
                                </div>

                                {tx.receiptUrl ? (
                                    <div className="w-full md:w-64 bg-gray-50 border-t md:border-t-0 md:border-l border-gray-100 flex flex-col items-center justify-center p-4">
                                        <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Reçu de paiement</p>
                                        <div
                                            className="relative group cursor-pointer w-full aspect-[3/4] rounded-lg overflow-hidden border border-gray-200"
                                            onClick={() => setSelectedReceipt(tx.receiptUrl)}
                                        >
                                            <img src={tx.receiptUrl} alt="Reçu" className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                                <Eye className="text-white" />
                                            </div>
                                        </div>
                                        <a
                                            href={tx.receiptUrl}
                                            target="_blank"
                                            className="mt-3 text-sm text-orange-600 flex items-center gap-1 hover:underline"
                                        >
                                            <ExternalLink size={14} /> Ouvrir en grand
                                        </a>
                                    </div>
                                ) : (
                                    <div className="w-full md:w-64 bg-gray-50 border-t md:border-t-0 md:border-l border-gray-100 flex items-center justify-center p-6 text-center">
                                        <p className="text-sm text-gray-400">Aucun reçu fourni</p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Modal Image */}
                {selectedReceipt && (
                    <div
                        className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 cursor-zoom-out"
                        onClick={() => setSelectedReceipt(null)}
                    >
                        <img src={selectedReceipt} alt="Reçu Agrandi" className="max-w-full max-h-full object-contain" />
                        <button className="absolute top-6 right-6 text-white bg-white/10 p-2 rounded-full hover:bg-white/20 transition-colors">
                            <X size={24} />
                        </button>
                    </div>
                )}
            </main>
        </div>
    );
}
