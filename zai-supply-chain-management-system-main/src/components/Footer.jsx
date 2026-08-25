import React from 'react';
import { NavLink } from 'react-router';
import { FaPhone, FaMapMarkerAlt, FaEnvelope, FaFacebook, FaInstagram, FaYoutube } from 'react-icons/fa';
import logoImg from '../assets/images/zais-logo.png';

const Footer = () => {
    return (
        <footer className="w-full bg-[#111111] text-gray-300 pt-10 pb-6 border-t border-neutral-800">
            <div className="max-w-[1900px] mx-auto px-6 sm:px-12 grid grid-cols-1 md:grid-cols-4 gap-8 pb-10">
                
                {/* Column 1: Brand & Logo */}
                <div className="flex items-start gap-3">
                    <img
                        src={logoImg}
                        alt="Zai's Billiards"
                        className="w-12 h-12 rounded-full object-cover ring-2 ring-[#5cba67]/30 flex-shrink-0"
                    />
                    <div className="flex flex-col">
                        <span className="font-bold text-lg leading-none text-white">
                            ZAI'S
                        </span>
                        <span className="text-[10px] font-bold tracking-widest text-[#5cba67] mt-0.5">
                            BILLIARD HALL AND BAR
                        </span>
                    </div>
                </div>

                {/* Column 2: Quick Links */}
                <div className="flex flex-col gap-2">
                    <h3 className="text-[#5cba67] text-xs font-extrabold tracking-widest uppercase mb-">
                        QUICK LINKS
                    </h3>
                    <NavLink to="/" className="text-sm hover:text-white transition-colors w-fit">
                        Home
                    </NavLink>
                    <NavLink to="/book" className="text-sm hover:text-white transition-colors w-fit">
                        Book a Table
                    </NavLink>
                    <NavLink to="/my-reservations" className="text-sm hover:text-white transition-colors w-fit">
                        My Reservation
                    </NavLink>
                </div>

                {/* Column 3: Contact Us */}
                <div className="flex flex-col gap-2.5">
                    <h3 className="text-[#5cba67] text-xs font-extrabold tracking-widest uppercase mb-1">
                        CONTACT US
                    </h3>
                    <div className="flex items-center gap-2.5 text-sm">
                        <FaPhone className="w-3.5 h-3.5 text-white flex-shrink-0" />
                        <span>0912 345 6789</span>
                    </div>
                    <a
                        href="https://maps.app.goo.gl/QsmD5gq7iXRkcBkF6"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-start gap-2.5 text-sm hover:underline"
                    >
                        <FaMapMarkerAlt className="w-3.5 h-3.5 text-white mt-1 flex-shrink-0" />
                        <span>Bayan-Bayanan Avenue, Marikina City, Metro Manila</span>
                    </a>
                    <div className="flex items-center gap-2.5 text-sm">
                        <FaEnvelope className="w-3.5 h-3.5 text-white flex-shrink-0" />
                        <span>test@gmail.com</span>
                    </div>
                </div>

                {/* Column 4: Follow Us */}
                <div className="flex flex-col gap-3">
                    <h3 className="text-[#5cba67] text-xs font-extrabold tracking-widest uppercase mb-1">
                        FOLLOW US
                    </h3>
                    <div className="flex items-center gap-4 text-white">
                        <a href="https://www.facebook.com/zaisbilliardhallandbar/" target="_blank" rel="noreferrer" className="hover:text-[#5cba67] transition-colors" title="Facebook">
                            <FaFacebook className="w-5 h-5" />
                        </a>
                    </div>
                </div>

            </div>

            {/* Bottom Copyright */}
            <div className="border-t border-neutral-800/60 pt-5 text-center text-xs text-white">
                © {new Date().getFullYear()} Zai's Billiard Hall and Bar. All rights reserved.
            </div>
        </footer>
    );
};

export default Footer;