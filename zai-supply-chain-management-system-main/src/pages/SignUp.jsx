import { useContext, useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router';
import bgImage from '../assets/images/billiards-lg-bg.jpg';
import logoImage from '../assets/images/zais-logo.png';
import { supabase } from '../utils/supabase';
import { SessionContext } from '../contexts/SessionContext';
import EyeIcon from '../components/icons/EyeIcon';

const SignUp = () => {
    const { session } = useContext(SessionContext);
    const navigate = useNavigate();

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    useEffect(() => {
        if (session) {
            navigate('/');
        }
    }, [session, navigate]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        const formData = new FormData(event.target);

        const firstName = formData.get('firstName')?.trim();
        const lastName = formData.get('lastName')?.trim();
        const email = formData.get('email')?.trim();
        const password = formData.get('password');
        const confirmPassword = formData.get('confirmPassword');

        // -----------------------------
        // VALIDATION
        // -----------------------------

        if (!firstName) {
            alert('Please enter your first name.');
            return;
        }

        if (!lastName) {
            alert('Please enter your last name.');
            return;
        }

        if (!email) {
            alert('Please enter your email address.');
            return;
        }

        if (!password) {
            alert('Please enter a password.');
            return;
        }

        if (password !== confirmPassword) {
            alert('Passwords do not match!');
            return;
        }

        if (password.length < 6) {
            alert('Password must be at least 6 characters long.');
            return;
        }

        // -----------------------------
        // CREATE SUPABASE ACCOUNT
        // -----------------------------

        const {
            data: signUpData,
            error: signUpError,
        } = await supabase.auth.signUp({
            email,
            password,
        });

        if (signUpError) {
            console.error('Sign up error:', signUpError);
            alert(signUpError.message);
            return;
        }

        if (!signUpData?.user) {
            alert('Unable to create account.');
            return;
        }

        // -----------------------------
        // CREATE PROFILE
        // -----------------------------

        const {
            data: profileData,
            error: profileError,
        } = await supabase
            .from('profiles')
            .insert([
                {
                    id: signUpData.user.id,
                    first_name: firstName,
                    last_name: lastName,
                    email: email,
                    role: 'user',
                },
            ])
            .select();

        if (profileError) {
            console.error('Profile creation error:', profileError);

            alert(
                `Account was created, but the profile could not be saved.\n\n${profileError.message}`
            );

            return;
        }

        console.log('Profile created:', profileData);

        alert('Account created successfully!');

        navigate('/log-in');
    };

    return (
        <div
            className="min-h-screen w-full flex items-center justify-center bg-cover bg-center relative p-4 sm:p-6 font-['DM_Sans']"
            style={{
                backgroundImage: `url(${bgImage})`,
            }}
        >
            {/* Background Overlay */}
            <div className="absolute inset-0 bg-black/80 backdrop-blur-xs"></div>

            {/* Main Container */}
            <div className="relative z-10 w-full max-w-5xl overflow-hidden flex flex-col md:flex-row min-h-[600px]">

                {/* LEFT SIDE - BRANDING */}
                <div
                    className="w-full md:w-[35%] flex items-center justify-center p-8 relative overflow-hidden min-h-[260px] bg-cover bg-center"
                    style={{
                        backgroundImage: `url(${bgImage})`,
                    }}
                >
                    {/* Dark Overlay */}
                    <div className="absolute inset-0 bg-black/80"></div>

                    {/* Logo */}
                    <div className="w-35 h-35 sm:w-35 sm:h-35 rounded-full border border-white overflow-hidden flex items-center justify-center shadow-xl z-10 bg-black">
                        <img
                            src={logoImage}
                            alt="Zai's Billiard Hall and Bar"
                            className="w-full h-full object-cover scale-[1.3]"
                        />
                    </div>
                </div>

                {/* RIGHT SIDE - SIGNUP */}
                <div className="w-full md:w-[65%] bg-white flex flex-col justify-between text-[#000000]">

                    <div>

                        {/* Navigation Tabs */}
                        <div className="flex w-full text-base font-semibold border-s border-gray-100">

                            {/* Login */}
                            <Link
                                to="/log-in"
                                className="w-1/2 py-4 text-center bg-[#f5f6f7] text-gray-700 hover:bg-[#eef0f1] hover:text-gray-900 flex items-center justify-center font-semibold transition-colors duration-200"
                            >
                                Log In
                            </Link>

                            {/* Signup */}
                            <div className="w-1/2 py-3 text-center bg-white text-gray-900 font-bold relative flex flex-col items-center justify-center">
                                <span>Sign Up</span>

                                <div className="absolute bottom-2 h-1 w-14 bg-[#204226]" />
                            </div>
                        </div>

                        {/* Form Content */}
                        <div className="px-8 sm:px-20 pt-8 pb-2">

                            {/* Heading */}
                            <div className="mb-5">
                                <h1 className="text-xl sm:text-2xl font-bold text-[#204226] tracking-tight">
                                    Create Your Account.
                                </h1>

                                <p className="text-sm text-black mt-1 font-normal">
                                    Join Zai's Billiard Hall and Bar and start your game
                                </p>
                            </div>

                            {/* Signup Form */}
                            <form
                                onSubmit={handleSubmit}
                                className="space-y-3"
                            >

                                {/* First Name + Last Name */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                                    {/* First Name */}
                                    <div className="space-y-1">
                                        <label className="block text-xs sm:text-sm font-normal text-gray-500">
                                            First Name
                                        </label>

                                        <input
                                            name="firstName"
                                            type="text"
                                            required
                                            autoComplete="given-name"
                                            placeholder="Enter your first name"
                                            className="w-full bg-white px-4 py-2 rounded-lg border border-gray-400 text-sm sm:text-base focus:outline-none focus:ring-1 focus:ring-[#204226] focus:border-transparent placeholder-gray-400 [&:-webkit-autofill]:shadow-[0_0_0_1000px_white_inset] [&:-webkit-autofill]:[-webkit-text-fill-color:#1a1a1a]"
                                        />
                                    </div>

                                    {/* Last Name */}
                                    <div className="space-y-1">
                                        <label className="block text-xs sm:text-sm font-normal text-gray-500">
                                            Last Name
                                        </label>

                                        <input
                                            name="lastName"
                                            type="text"
                                            required
                                            autoComplete="family-name"
                                            placeholder="Enter your last name"
                                            className="w-full bg-white px-4 py-2 rounded-lg border border-gray-400 text-sm sm:text-base focus:outline-none focus:ring-1 focus:ring-[#204226] focus:border-transparent placeholder-gray-400 [&:-webkit-autofill]:shadow-[0_0_0_1000px_white_inset] [&:-webkit-autofill]:[-webkit-text-fill-color:#1a1a1a]"
                                        />
                                    </div>
                                </div>

                                {/* Email */}
                                <div className="space-y-1">
                                    <label className="block text-xs sm:text-sm font-normal text-gray-500">
                                        Email Address
                                    </label>

                                    <input
                                        name="email"
                                        type="email"
                                        required
                                        autoComplete="email"
                                        placeholder="eg. johndoe@gmail.com"
                                        className="w-full bg-white px-4 py-2 rounded-lg border border-gray-400 text-sm sm:text-base focus:outline-none focus:ring-1 focus:ring-[#204226] focus:border-transparent placeholder-gray-400 [&:-webkit-autofill]:shadow-[0_0_0_1000px_white_inset] [&:-webkit-autofill]:[-webkit-text-fill-color:#1a1a1a]"
                                    />
                                </div>

                                {/* Passwords */}
                                <div className="space-y-1">

                                    <label className="block text-xs sm:text-sm font-normal text-gray-500">
                                        Create Password
                                    </label>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                                        {/* Password */}
                                        <div className="relative">
                                            <input
                                                name="password"
                                                type={
                                                    showPassword
                                                        ? 'text'
                                                        : 'password'
                                                }
                                                required
                                                autoComplete="new-password"
                                                placeholder="Enter your password"
                                                className="w-full bg-white pl-4 pr-10 py-2 rounded-lg border border-gray-400 text-sm sm:text-base focus:outline-none focus:ring-1 focus:ring-[#204226] focus:border-transparent placeholder-gray-400 [&:-webkit-autofill]:shadow-[0_0_0_1000px_white_inset] [&:-webkit-autofill]:[-webkit-text-fill-color:#1a1a1a]"
                                            />

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setShowPassword(
                                                        !showPassword
                                                    )
                                                }
                                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                                                aria-label="Toggle password visibility"
                                            >
                                                <EyeIcon
                                                    showPassword={showPassword}
                                                    className="w-5 h-5"
                                                />
                                            </button>
                                        </div>

                                        {/* Confirm Password */}
                                        <div className="relative">
                                            <input
                                                name="confirmPassword"
                                                type={
                                                    showConfirmPassword
                                                        ? 'text'
                                                        : 'password'
                                                }
                                                required
                                                autoComplete="new-password"
                                                placeholder="Confirm your password"
                                                className="w-full bg-white pl-4 pr-10 py-2 rounded-lg border border-gray-400 text-sm sm:text-base focus:outline-none focus:ring-1 focus:ring-[#204226] focus:border-transparent placeholder-gray-400 [&:-webkit-autofill]:shadow-[0_0_0_1000px_white_inset] [&:-webkit-autofill]:[-webkit-text-fill-color:#1a1a1a]"
                                            />

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setShowConfirmPassword(
                                                        !showConfirmPassword
                                                    )
                                                }
                                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                                                aria-label="Toggle confirm password visibility"
                                            >
                                                <EyeIcon
                                                    showPassword={
                                                        showConfirmPassword
                                                    }
                                                    className="w-5 h-5"
                                                />
                                            </button>
                                        </div>

                                    </div>
                                </div>

                                {/* Submit */}
                                <button
                                    type="submit"
                                    className="w-full bg-[#204226] hover:bg-black transition-colors text-white font-semibold py-2 px-10 rounded-lg text-sm sm:text-base shadow-sm mt-1"
                                >
                                    Sign Up
                                </button>

                            </form>

                            {/* Divider */}
                            <div className="relative flex py-3 items-center">
                                <div className="flex-grow border-t border-gray-300"></div>

                                <span className="flex-shrink mx-4 text-xs text-gray-400 font-medium lowercase tracking-wider">
                                    or
                                </span>

                                <div className="flex-grow border-t border-gray-300"></div>
                            </div>

                            {/* Login Redirect */}
                            <p className="text-center text-xs sm:text-sm text-gray-500">
                                Already have an account?{' '}

                                <Link
                                    to="/log-in"
                                    className="font-semibold text-[#204226] hover:underline"
                                >
                                    Log in
                                </Link>
                            </p>

                        </div>
                    </div>

                    {/* Footer */}
                    <p className="text-xs text-center text-gray-500 pb-6 px-1 font-normal">
                        By signing up, you agree to our{' '}

                        <a
                            href="#"
                            className="underline font-semibold text-[#204226]"
                        >
                            Terms of Service
                        </a>

                        {' '}and{' '}

                        <a
                            href="#"
                            className="underline font-bold text-[#204226]"
                        >
                            Privacy Policy
                        </a>
                        .
                    </p>

                </div>
            </div>
        </div>
    );
};

export default SignUp;