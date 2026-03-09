"use client";

import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { LogIn } from "lucide-react";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const { login } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        const result = await login(email, password);
        if (!result.success) {
            setError(result.error || "Email ou mot de passe incorrect");
        }
    };

    return (
        <div className="min-h-screen bg-white flex items-center justify-center p-4">
            <div className="max-w-sm w-full">
                {/* Logo */}
                <div className="flex flex-col items-center mb-10">
                    <div className="w-16 h-16 bg-[#0CB7F2] rounded-2xl flex items-center justify-center mb-4">
                        <span className="text-white text-2xl font-bold">T</span>
                    </div>
                    <h1 className="text-xl font-bold text-gray-900">TerangaJob</h1>
                    <p className="text-gray-400 mt-1 text-sm">Interface d'administration</p>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-5">
                    {error && (
                        <div className="bg-red-50 text-red-500 p-3 rounded-xl text-sm font-medium border border-red-100">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">
                            Adresse Email
                        </label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#0CB7F2] focus:ring-2 focus:ring-[#E8F7FE] transition-all outline-none text-sm"
                            placeholder="admin@terangajob.sn"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">
                            Mot de passe
                        </label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#0CB7F2] focus:ring-2 focus:ring-[#E8F7FE] transition-all outline-none text-sm"
                            placeholder="••••••••"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-[#0CB7F2] hover:bg-[#0AA8E0] text-white font-semibold py-3 rounded-xl transition-all active:scale-[0.98]"
                    >
                        Se connecter
                    </button>
                </form>

                <p className="text-gray-300 text-xs text-center mt-10">
                    &copy; 2026 TerangaJob Admin. Accès réservé.
                </p>
            </div>
        </div>
    );
}
