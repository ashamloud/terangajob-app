"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { useRouter, usePathname } from 'next/navigation';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            try {
                if (firebaseUser) {
                    const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
                    const data = userDoc.data();

                    if (data && (data.role === 'admin' || data.isAdmin)) {
                        setUser(firebaseUser);
                        setUserData(data);
                        if (pathname === '/login') {
                            router.push('/');
                        }
                    } else {
                        await signOut(auth);
                        setUser(null);
                        setUserData(null);
                        if (pathname !== '/login') {
                            router.push('/login?error=unauthorized');
                        }
                    }
                } else {
                    setUser(null);
                    setUserData(null);
                    if (pathname !== '/login') {
                        router.push('/login');
                    }
                }
            } catch (error) {
                console.error("Auth error:", error);
                // On error, we still need to stop loading
            } finally {
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, [pathname, router]);

    const login = async (email, password) => {
        setLoading(true);
        try {
            await signInWithEmailAndPassword(auth, email, password);
            return { success: true };
        } catch (error) {
            setLoading(false);
            return { success: false, error: error.message };
        }
    };

    const logout = async () => {
        await signOut(auth);
        router.push('/login');
    };

    const showLoading = loading && pathname !== '/login';

    return (
        <AuthContext.Provider value={{ user, userData, loading, login, logout }}>
            {showLoading ? (
                <div className="min-h-screen bg-white flex items-center justify-center">
                    <div className="flex flex-col items-center gap-4">
                        <div className="w-12 h-12 border-4 border-[#0CB7F2] border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-gray-400 font-medium">Chargement du dashboard...</p>
                    </div>
                </div>
            ) : (
                children
            )}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
