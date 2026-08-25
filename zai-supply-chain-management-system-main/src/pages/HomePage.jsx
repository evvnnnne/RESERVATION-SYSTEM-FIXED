import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router';
import { 
    FaArrowRight, 
    FaCalendarPlus, 
    FaClock, 
    FaUserFriends 
} from 'react-icons/fa';
import { SessionContext } from '../contexts/SessionContext';
import MainLayout from '../layouts/MainLayout';
import bgImage from '../assets/images/billiards-lg-bg.jpg'; 
import aboutImg from '../assets/images/snooker-table.jpg'; 

const HomePage = () => {
    const { session } = useContext(SessionContext);
    const navigate = useNavigate();

    const handleBookingClick = (e) => {
        if (!session) {
            e.preventDefault();
            navigate('/log-in');
        }
    };
return (
    <MainLayout>
        <div className="bg-[#fcfcfc] text-gray-900 font-['DM_Sans'] min-h-screen">

                {/* Hero Section */}
                <section 
                    className="relative w-full bg-cover bg-center pt-28 pb-24 px-6 sm:px-12 md:px-20 text-white overflow-hidden -mt-[88px]"
                    style={{ backgroundImage: `url(${bgImage})` }}
                >
                    {/* Dark Overlay */}
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-xs"></div>

                    {/* Content */}
                    <div className="relative z-10 max-w-7xl mx-auto space-y-4 pt-30 pb-8">
                        <div>
                            <span className="text-[#F1D684] font-extrabold text-s tracking-widest uppercase block">
                                PLAY. RESERVE. ENJOY
                            </span>
                            <div className="w-16 h-[2px] bg-[#F1D684] mt-1"></div>
                        </div>
                        
                        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight">
                            Welcome to Zai’s <br />
                            Billiard Hall and Bar
                        </h1>
                        
                        <p className="text-white text-sm sm:text-base max-w-lg font-normal leading-relaxed">
                            Reserve your table and enjoy the best billiard experience.
                        </p>

                        <div className="pt-1">
                            <Link
                                to="/book"
                                onClick={handleBookingClick}
                                className="inline-flex items-center gap-2 bg-[#204226] hover:bg-[#2b582d] text-white font-semibold px-6 py-3 rounded-lg text-sm transition-all shadow-md"
                            >
                                Book a Table <FaArrowRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Feature Cards Section */}
                <section className="max-w-6xl mx-auto px-6 sm:px-12 py-16">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Easy Booking */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-5">
                            <div className="w-14 h-14 rounded-full bg-[#3a753c]/10 flex items-center justify-center flex-shrink-0 text-[#204226]">
                                <FaCalendarPlus className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="font-bold text-black text-base">Easy Booking</h3>
                                <p className="text-s text-gray-500 mt-1 leading-snug">
                                    Reserve your table in just a few clicks.
                                </p>
                            </div>
                        </div>

                        {/* Flexible Hours */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-5">
                            <div className="w-14 h-14 rounded-full bg-[#3a753c]/10 flex items-center justify-center flex-shrink-0 text-[#204226]">
                                <FaClock className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="font-bold text-black text-base">Flexible Hours</h3>
                                <p className="text-s text-gray-500 mt-1 leading-snug">
                                    Play your way with flexible time slots.
                                </p>
                            </div>
                        </div>

                        {/* Group Play */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-5">
                            <div className="w-14 h-14 rounded-full bg-[#3a753c]/10 flex items-center justify-center flex-shrink-0 text-[#204226]">
                                <FaUserFriends className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="font-bold text-black text-base">Group Play</h3>
                                <p className="text-s text-gray-500 mt-1 leading-snug">
                                    Perfect for friends, family, and events.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* About Us Section */}
                <section className="max-w-6xl mx-auto px-6 sm:px-12 py-8">
                    <div className="bg-white rounded-2xl p-6 sm:p-10 flex flex-col md:flex-row items-center gap-10">
                        {/* Image Container */}
                        <div className="w-full md:w-1/2 h-72 sm:h-80 rounded-2xl overflow-hidden flex-shrink-0 shadow-sm">
                            <img
                                src={aboutImg}
                                alt="Zai's Billiards Drink and Table"
                                className="w-full h-full object-cover"
                            />
                        </div>

                        {/* About Us Content */}
                        <div className="w-full md:w-1/2 space-y-4">
                            <span className="text-[#204226] font-extrabold text-s tracking-widest uppercase block">
                                ABOUT US
                            </span>

                            <h2 className="text-2xl sm:text-4xl font-extrabold text-black leading-tight">
                                Your Premier Billiard Destination in Marikina
                            </h2>

                            <p className="text-black text-xs sm:text-sm leading-relaxed">
                                Zai’s Billiard Hall and Bar has been a favorite destination for billiards enthusiasts in Marikina since 2012. Conveniently located along Bayan-Bayanan Avenue, Marikina City, Metro Manila, we provide a welcoming space where friends and families can enjoy quality billiards, delicious food, and refreshing beverages.
                            </p>
                        </div>
                    </div>
                </section>

                {/* How to Book Section */}
                <section className="max-w-7xl mx-auto px-6 sm:px-10 py-30">
                    <div className="text-center space-y-1 mb-22">
                        <span className="text-[#204226] font-extrabold text-s tracking-widest uppercase block">
                            HOW TO BOOK?
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-black">
                            Easy Steps to Reserve Your Table
                        </h2>
                    </div>

                    <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12">

                        {/* Step 1 */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 text-center relative pt-8 flex flex-col items-center z-10">
                            <div className="absolute -top-5 w-10 h-10 rounded-full bg-[#204226] text-white font-bold text-sm flex items-center justify-center shadow-md">
                                1
                            </div>
                            <h3 className="font-bold text-sm text-gray-900 mb-2">Select Table & Time</h3>
                            <p className="text-s text-gray-500 leading-snug">
                                Choose your preferred table, date, and time slot.
                            </p>
                        </div>

                        {/* Step 2 */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 text-center relative pt-8 flex flex-col items-center z-10">
                            <div className="absolute -top-5 w-10 h-10 rounded-full bg-[#204226] text-white font-bold text-sm flex items-center justify-center shadow-md">
                                2
                            </div>
                            <div className="font-bold text-sm text-gray-900 mb-2">
                                <h3>Add Food & Drinks</h3>
                            </div>
                            <p className="text-s text-gray-500 leading-snug">
                                Optional pre-order from our menu.
                            </p>
                        </div>

                        {/* Step 3 */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 text-center relative pt-8 flex flex-col items-center z-10">
                            <div className="absolute -top-5 w-10 h-10 rounded-full bg-[#204226] text-white font-bold text-sm flex items-center justify-center shadow-md">
                                3
                            </div>
                            <h3 className="font-bold text-sm text-gray-900 mb-2">No Advance Payment</h3>
                            <p className="text-s text-gray-500 leading-snug">
                                Book a table, confirm and pay at the counter.
                            </p>
                        </div>

                        {/* Step 4 */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 text-center relative pt-8 flex flex-col items-center z-10">
                            <div className="absolute -top-5 w-10 h-10 rounded-full bg-[#204226] text-white font-bold text-sm flex items-center justify-center shadow-md">
                                4
                            </div>
                            <h3 className="font-bold text-sm text-gray-900 mb-2">Get Confirmation</h3>
                            <p className="text-s text-gray-500 leading-snug">
                                Receive receipt and booking details.
                            </p>
                        </div>
                    </div>
                </section>
        </div>
    </MainLayout>
);
};

export default HomePage;