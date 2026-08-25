import { useContext, useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router';
import bgImage from '../assets/images/billiards-lg-bg.jpg';
import logoImage from '../assets/images/zais-logo.png';
import { supabase } from '../utils/supabase';
import { SessionContext } from '../contexts/SessionContext';
import EyeIcon from '../components/icons/EyeIcon';

const LogIn = () => {
    const { profile } = useContext(SessionContext);
    const navigate = useNavigate();
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        if (profile?.role === "user") {
            navigate("/");
        } else if (profile?.role === "staff" || profile?.role === "owner") {
            navigate("/admin/dashboard");
        }
    }, [profile, navigate]);

    const handleSubmit = async (event) => {
    event.preventDefault();

    const formData = new FormData(event.target);

    const email = formData.get("email");
    const password = formData.get("password");

    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });

    if (error) {
        console.error("LOGIN ERROR:", error);
        alert(error.message);
        return;
    }

    console.log("LOGIN SUCCESS:", data);

    // Login was successful
    if (data?.user) {
        navigate("/", { replace: true });
    }
};

    return (
        <div
            className="min-h-screen w-full flex items-center justify-center bg-cover bg-center relative p-4 sm:p-6 font-['DM_Sans']"
            style={{ backgroundImage: `url(${bgImage})` }}
        >
            {/* Background Overlay */}
            <div className="absolute inset-0 bg-black/80 backdrop-blur-xs"></div>

            {/* Main Container Card */}
            <div className="relative z-10 w-full max-w-5xl overflow-hidden flex flex-col md:flex-row min-h-[600px]">

                {/* Left Side (Branding & Logo) */}
                <div
                    className="w-full md:w-[35%] flex items-center justify-center p-8 relative overflow-hidden min-h-[260px] bg-cover bg-center"
                    style={{
                        backgroundImage: `url(${bgImage})`,
                    }}
                >
                    {/* Dark overlay */}
                    <div className="absolute inset-0 bg-black/80"></div>

                    {/* Logo */}
                    <div className="w-35 h-35 sm:w-35 sm:h-35 rounded-full border-[1px] border-white overflow-hidden flex items-center justify-center shadow-xl z-10 bg-black">
                        <img
                            src={logoImage}
                            alt="Zai's Billiard Hall and Bar"
                            className="w-full h-full object-cover scale-[1.3]"
                        />
                    </div>
                </div>

                {/* Right Side (Auth Form) */}
                <div className="w-full md:w-[65%] bg-white flex flex-col justify-between text-[#000000]">
                    <div>

                        {/* Header Navigation Tabs */}
                        <div className="flex w-full text-base font-semibold border-s border-gray-100">
                            <div className="w-1/2 py-3 text-center bg-white text-gray-900 font-bold relative flex flex-col items-center justify-center cursor-default">
                                <span>Log In</span>
                                <div className="absolute bottom-2 h-1 w-14 bg-[#204226]" />
                            </div>

                            <Link
                                to="/sign-up"
                                className="w-1/2 py-4 text-center bg-[#f5f6f7] text-gray-700 hover:bg-[#eef0f1] hover:text-gray-900 flex items-center justify-center font-semibold transition-colors duration-200"
                            >
                                Sign Up
                            </Link>
                        </div>

                        {/* Form Content */}
                        <div className="px-8 sm:px-20 pt-14 pb-2">
                            <div className="mb-8">
                                <h1 className="text-xl sm:text-2xl font-bold text-[#204226] tracking-tight">
                                    Welcome back.
                                </h1>
                                <p className="text-sm text-black mt-1 font-normal">
                                    Log in to continue your experience.
                                </p>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-2">

                                {/* Email Field */}
                                <div className="space-y-1">
                                    <label className="block text-xs sm:text-sm font-regular text-gray-500">
                                        Email Address
                                    </label>
                                    <input
                                        name="email"
                                        type="email"
                                        required
                                        placeholder="Enter your email address"
                                        className="w-full bg-white px-4 py-2.5 sm:py-2 rounded-lg border border-gray-400 text-sm sm:text-base focus:outline-none focus:ring-1 focus:ring-[#204226] focus:border-transparent placeholder-gray-400 [&:-webkit-autofill]:shadow-[0_0_0_1000px_white_inset] [&:-webkit-autofill]:[-webkit-text-fill-color:#1a1a1a]"
                                    />
                                </div>

                                {/* Password Field */}
                                <div className="space-y-1">
                                    <label className="block text-xs sm:text-sm font-regular text-gray-500">
                                        Password
                                    </label>

                                    <div className="relative">
                                        <input
                                            name="password"
                                            type={showPassword ? "text" : "password"}
                                            required
                                            placeholder="Enter your password"
                                            className="w-full bg-white pl-4 pr-10 py-2.5 sm:py-2 rounded-lg border border-gray-400 text-sm sm:text-base focus:outline-none focus:ring-1 focus:ring-[#204226] focus:border-transparent placeholder-gray-400 [&:-webkit-autofill]:shadow-[0_0_0_1000px_white_inset] [&:-webkit-autofill]:[-webkit-text-fill-color:#1a1a1a]"
                                        />

                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                                            aria-label="Toggle password visibility"
                                        >
                                            <EyeIcon showPassword={showPassword} className="w-5 h-5" />
                                        </button>
                                    </div>
                                </div>

                                {/* Forgot Password */}
                                <div className="flex items-center justify-end text-xs sm:text-sm pt-2">
                                    <a
                                        href="#"
                                        className="font-semibold text-[#204226] underline underline-offset-2"
                                    >
                                        Forgot password?
                                    </a>
                                </div>

                                {/* Submit Button */}
                                <button
                                    type="submit"
                                    className="w-full bg-[#204226] hover:bg-black transition-colors text-white font-semibold py-2 px-10 rounded-lg text-sm sm:text-base shadow-sm mt-1"
                                >
                                    Log In
                                </button>
                            </form>

                            {/* Divider */}
                            <div className="relative flex py-5 items-center">
                                <div className="flex-grow border-t border-gray-300"></div>
                                <span className="flex-shrink mx-4 text-xs text-gray-400 font-medium lowercase tracking-wider">or</span>
                                <div className="flex-grow border-t border-gray-300"></div>
                            </div>

                            {/* Sign Up Redirect */}
                            <p className="text-center text-xs sm:text-s text-gray-500">
                                New to Zai's Billiard Hall and Bar?{' '}
                                <Link to="/sign-up" className="font-semibold text-[#204226] hover:underline">
                                    Sign up
                                </Link>
                            </p>
                        </div>
                    </div>

                    {/* Footer Links */}
                    <p className="text-xs text-center text-gray-500 pb-8 px-1 font-normal">
                        By logging in, you agree to our{' '}
                        <a href="#" className="underline font-semibold text-[#204226]">Terms of Service</a> and{' '}
                        <a href="#" className="underline font-bold text-[#204226]">Privacy Policy</a>.
                    </p>

                </div>

            </div>

        </div>
    );
};

export default LogIn;