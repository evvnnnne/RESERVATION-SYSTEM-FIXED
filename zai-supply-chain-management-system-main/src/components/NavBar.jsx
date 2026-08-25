import React, { useContext, useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router';
import { SessionContext } from '../contexts/SessionContext';
import { supabase } from '../utils/supabase';
import { FaCheck, FaEdit, FaTimes, FaUser } from 'react-icons/fa';
import logoImg from '../assets/images/zais-logo.png';

const NavBar = () => {
    const { session, profile, setProfile } = useContext(SessionContext);
    const navigate = useNavigate();
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const profileMenuRef = useRef(null);

    useEffect(() => {
        setFirstName(profile?.first_name || '');
        setLastName(profile?.last_name || '');
    }, [profile]);

    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
                setIsProfileOpen(false);
                setIsEditing(false);
            }
        };

        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, []);

    const handleLogout = async () => {
        const { error } = await supabase.auth.signOut();
        if (error) alert("Error logging out");
        setIsProfileOpen(false);
        navigate('/log-in');
    };

    const handleProfileSave = async () => {
        const updatedFirstName = firstName.trim();
        const updatedLastName = lastName.trim();

        if (!updatedFirstName || !updatedLastName) {
            alert('First name and last name are required.');
            return;
        }

        const { data, error } = await supabase
            .from('profiles')
            .update({ first_name: updatedFirstName, last_name: updatedLastName })
            .eq('id', session.user.id)
            .select()
            .maybeSingle();

        if (error) {
            alert(`Unable to update profile: ${error.message}`);
            return;
        }

        setProfile(data || { ...profile, first_name: updatedFirstName, last_name: updatedLastName });
        setIsEditing(false);
    };

    return (
        <header className="sticky top-0 z-50 w-full pt-4 pb-2 px-3 sm:px-6 bg-transparent">
            <div className="max-w-[1900px] mx-auto bg-[#204226] text-white rounded-xl shadow-xl px-6 sm:px-10 py-3 flex items-center justify-between border border-emerald-900/40">
                
                {/* Left: Logo, Brand Text & Nav */}
                <div className="flex items-center gap-8">
                    {/* Brand */}
                    <NavLink to="/" className="flex items-center gap-3 flex-shrink-0 group">
                        <img
                            src={logoImg}
                            alt="Zai's Billiards"
                            className="w-10 h-10 rounded-full object-cover ring-2 ring-[#4ade80]/20 group-hover:scale-105 transition-transform"
                        />
                        <div className="hidden md:flex flex-col">
                            <span className="font-bold text-sm leading-none text-white">
                                ZAI'S
                            </span>
                            <span className="text-[8px] font-bold tracking-widest text-[#5cba67] mt-0.5">
                                BILLIARD HALL AND BAR
                            </span>
                        </div>
                    </NavLink>

                    {/* Navigation Links */}
                    <nav className="flex items-center gap-2 sm:gap-4 text-[12px] font-bold tracking-wider">
                        <NavLink
                            to="/"
                            className={({ isActive }) =>
                                isActive
                                    ? 'bg-white text-[#204226] px-4 py-2 rounded-lg shadow-sm font-bold transition-all'
                                    : 'text-gray-200 hover:text-white hover:bg-white/10 px-4 py-2 rounded-lg transition-all'
                            }
                        >
                            HOME
                        </NavLink>

                        <NavLink
                            to="/book"
                            className={({ isActive }) =>
                                isActive
                                    ? 'bg-white text-[#204226] px-4 py-2 rounded-lg shadow-sm font-bold transition-all'
                                    : 'text-gray-200 hover:text-white hover:bg-white/10 px-4 py-2 rounded-lg transition-all'
                            }
                        >
                            BOOK
                        </NavLink>

                        <NavLink
                            to="/my-reservations"
                            className={({ isActive }) =>
                                isActive
                                    ? 'bg-white text-[#204226] px-4 py-2 rounded-lg shadow-sm font-bold transition-all'
                                    : 'text-gray-200 hover:text-white hover:bg-white/10 px-4 py-2 rounded-lg transition-all'
                            }
                        >
                            MY RESERVATION
                        </NavLink>

                        {(profile?.role === 'staff' || profile?.role === 'owner') && (
                            <NavLink
                                to="/admin/dashboard"
                                className={({ isActive }) =>
                                    isActive
                                        ? 'bg-white text-[#204226] px-4 py-2 rounded-lg shadow-sm font-bold transition-all'
                                        : 'text-gray-200 hover:text-white hover:bg-white/10 px-4 py-2 rounded-lg transition-all'
                                }
                            >
                                ADMIN
                            </NavLink>
                        )}
                    </nav>
                </div>

                {/* Right: User Profile */}
                <div className="relative flex items-center" ref={profileMenuRef}>
                    {session ? (
                        <button
                            type="button"
                            onClick={() => setIsProfileOpen((isOpen) => !isOpen)}
                            title="Profile"
                            aria-expanded={isProfileOpen}
                            className="p-2 rounded-lg text-gray-200 hover:text-white hover:bg-white/10 transition-all"
                        >
                            <FaUser className="w-4 h-4 text-white" />
                        </button>
                    ) : (
                        <NavLink
                            to="/log-in"
                            title="Log In"
                            className="p-2 rounded-lg text-gray-200 hover:text-white hover:bg-white/10 transition-all"
                        >
                            <FaUser className="w-4 h-4 text-white" />
                        </NavLink>
                    )}

                    {session && isProfileOpen && (
                        <div className="absolute right-0 top-full mt-3 w-72 rounded-xl border border-emerald-900/40 bg-white p-5 text-gray-900 shadow-2xl">
                            <div className="mb-4 border-b border-gray-100 pb-3">
                                <p className="text-[10px] font-bold uppercase tracking-widest text-[#204226]">Profile</p>
                                {isEditing ? (
                                    <div className="mt-3 space-y-2">
                                        <input
                                            value={firstName}
                                            onChange={(event) => setFirstName(event.target.value)}
                                            placeholder="First name"
                                            className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#204226]"
                                        />
                                        <input
                                            value={lastName}
                                            onChange={(event) => setLastName(event.target.value)}
                                            placeholder="Last name"
                                            className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#204226]"
                                        />
                                    </div>
                                ) : (
                                    <p className="mt-1 text-base font-bold">{profile?.first_name} {profile?.last_name}</p>
                                )}
                                <p className="mt-2 break-all text-xs text-gray-500">{session.user.email}</p>
                            </div>

                            {isEditing ? (
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={handleProfileSave}
                                        className="flex flex-1 items-center justify-center gap-2 rounded-md bg-[#204226] px-3 py-2 text-xs font-bold text-white hover:bg-[#2b582d]"
                                    >
                                        <FaCheck /> SAVE
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsEditing(false)}
                                        className="flex items-center justify-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50"
                                    >
                                        <FaTimes /> CANCEL
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setIsEditing(true)}
                                    className="mb-2 flex w-full items-center justify-center gap-2 rounded-md border border-[#204226] px-3 py-2 text-xs font-bold text-[#204226] hover:bg-[#204226] hover:text-white"
                                >
                                    <FaEdit /> EDIT DISPLAY NAME
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={handleLogout}
                                className="flex w-full items-center justify-center rounded-md bg-[#142b19] px-3 py-2 text-xs font-bold tracking-wider text-gray-200 hover:bg-red-900"
                            >
                                LOGOUT
                            </button>
                        </div>
                    )}
                </div>

            </div>
        </header>
    );
};

export default NavBar;