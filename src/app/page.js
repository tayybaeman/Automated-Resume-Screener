'use client';

import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import ThemeToggle from '@/components/ThemeToggle';
import { useEffect, useState } from 'react';

export default function Home() {
  const { currentUser, userRole, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-black transition-colors duration-300">
      {/* Navigation */}
      <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrolled ? 'bg-white/95 dark:bg-black/95 backdrop-blur-lg shadow-xl border-b-2 border-yellow-400 dark:border-yellow-500' : 'bg-transparent'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-yellow-400 dark:bg-yellow-500 rounded-xl flex items-center justify-center transform hover:rotate-12 transition-transform duration-300 shadow-lg">
                <span className="text-black font-black text-2xl">CV</span>
              </div>
              <h1 className="text-3xl font-black text-black dark:text-yellow-400">CV Checker</h1>
            </div>
            <div className="flex items-center gap-6">
              <Link href="#features" className="text-black dark:text-white font-bold hover:text-yellow-400 dark:hover:text-yellow-400 transition-colors hidden md:block">
                Features
              </Link>
              <Link href="#how-it-works" className="text-black dark:text-white font-bold hover:text-yellow-400 dark:hover:text-yellow-400 transition-colors hidden md:block">
                How It Works
              </Link>
              <Link href="/jobs" className="text-black dark:text-white font-bold hover:text-yellow-400 dark:hover:text-yellow-400 transition-colors hidden md:block">
                Jobs
              </Link>
              <ThemeToggle />
              {currentUser ? (
                <>
                  {userRole === 'admin' ? (
                    <Link
                      href="/admin/dashboard"
                      className="px-6 py-2.5 bg-yellow-400 dark:bg-yellow-500 text-black font-bold rounded-lg hover:bg-yellow-500 dark:hover:bg-yellow-400 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                    >
                      Admin Dashboard
                    </Link>
                  ) : (
                    <Link
                      href="/user/dashboard"
                      className="px-6 py-2.5 bg-yellow-400 dark:bg-yellow-500 text-black font-bold rounded-lg hover:bg-yellow-500 dark:hover:bg-yellow-400 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                    >
                      Dashboard
                    </Link>
                  )}
                  <button
                    onClick={logout}
                    className="px-6 py-2.5 border-2 border-black dark:border-yellow-400 text-black dark:text-yellow-400 font-bold rounded-lg hover:bg-black dark:hover:bg-yellow-400 hover:text-yellow-400 dark:hover:text-black transition-all duration-300"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="px-6 py-2.5 border-2 border-black dark:border-yellow-400 text-black dark:text-yellow-400 font-bold rounded-lg hover:bg-black dark:hover:bg-yellow-400 hover:text-yellow-400 dark:hover:text-black transition-all duration-300"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="px-6 py-2.5 bg-yellow-400 dark:bg-yellow-500 text-black font-bold rounded-lg hover:bg-yellow-500 dark:hover:bg-yellow-400 transition-all duration-300 shadow-lg"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-yellow-400/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-yellow-500/20 rounded-full blur-3xl animate-pulse" style={{animationDelay: '1s'}}></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16 animate-fade-in">
            <div className="inline-block mb-8">
              <div className="w-32 h-32 bg-gradient-to-br from-yellow-400 to-yellow-600 dark:from-yellow-500 dark:to-yellow-700 rounded-3xl flex items-center justify-center mx-auto transform rotate-3 hover:rotate-6 hover:scale-110 transition-all duration-300 shadow-2xl border-4 border-black dark:border-white">
                <span className="text-black font-black text-5xl">CV</span>
              </div>
            </div>
            <h1 className="text-7xl md:text-8xl font-black text-black dark:text-white mb-8 leading-tight">
              Your Dream Job
              <br />
              <span className="text-yellow-400 dark:text-yellow-500">Starts Here</span>
            </h1>
            <p className="text-2xl md:text-3xl text-gray-700 dark:text-gray-300 mb-12 max-w-3xl mx-auto font-semibold">
              AI-powered CV analysis that matches your skills with the perfect opportunities. Get hired faster! 🚀
            </p>
            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
              <Link
                href="/jobs"
                className="group px-12 py-6 bg-yellow-400 dark:bg-yellow-500 text-black text-xl font-black rounded-xl hover:bg-yellow-500 dark:hover:bg-yellow-400 transition-all duration-300 shadow-2xl hover:shadow-yellow-400/50 transform hover:-translate-y-2 border-4 border-black dark:border-white flex items-center gap-3"
              >
                Browse Jobs
                <span className="transform group-hover:translate-x-2 transition-transform">→</span>
              </Link>
              <Link
                href="/register"
                className="group px-12 py-6 bg-black dark:bg-white text-yellow-400 dark:text-black text-xl font-black rounded-xl hover:bg-gray-900 dark:hover:bg-gray-100 transition-all duration-300 shadow-2xl transform hover:-translate-y-2 border-4 border-yellow-400 dark:border-yellow-500 flex items-center gap-3"
              >
                Get Started Free
                <span className="transform group-hover:translate-x-2 transition-transform">→</span>
              </Link>
            </div>
          </div>

          {/* Hero Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-5xl mx-auto animate-slide-up">
            {[
              { number: '10K+', label: 'CVs Analyzed', emoji: '📄' },
              { number: '5K+', label: 'Jobs Posted', emoji: '💼' },
              { number: '98%', label: 'Match Accuracy', emoji: '🎯' },
              { number: '24/7', label: 'AI Support', emoji: '🤖' },
            ].map((stat, index) => (
              <div key={index} className="bg-white dark:bg-black p-6 rounded-2xl border-4 border-yellow-400 dark:border-yellow-500 shadow-xl transform hover:scale-105 transition-all duration-300">
                <div className="text-4xl mb-2">{stat.emoji}</div>
                <div className="text-4xl font-black text-black dark:text-yellow-400 mb-2">{stat.number}</div>
                <div className="text-sm font-bold text-gray-600 dark:text-gray-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-6xl font-black text-black dark:text-yellow-400 mb-6">
              Powerful Features
            </h2>
            <p className="text-2xl text-gray-700 dark:text-gray-300 max-w-3xl mx-auto">
              Everything you need to find your dream job and get hired faster
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: '🔍',
                title: 'Smart Job Search',
                description: 'Browse through hundreds of curated job listings tailored to your skills and experience.',
                color: 'bg-yellow-400 dark:bg-yellow-500'
              },
              {
                icon: '🤖',
                title: 'AI CV Analysis',
                description: 'Our advanced AI extracts key information from your CV and matches it with job requirements.',
                color: 'bg-black dark:bg-white'
              },
              {
                icon: '📊',
                title: 'Instant Scoring',
                description: 'Get real-time feedback on how well your CV matches each job posting with detailed scoring.',
                color: 'bg-yellow-400 dark:bg-yellow-500'
              },
              {
                icon: '📧',
                title: 'Auto Email',
                description: 'Automated email notifications for interview invitations and application updates.',
                color: 'bg-black dark:bg-white'
              },
              {
                icon: '💾',
                title: 'Secure Storage',
                description: 'Your CVs and data are securely stored in the cloud with Firebase protection.',
                color: 'bg-yellow-400 dark:bg-yellow-500'
              },
              {
                icon: '📱',
                title: 'User Dashboard',
                description: 'Manage your profile, track applications, and upload CVs all from one beautiful dashboard.',
                color: 'bg-black dark:bg-white'
              },
            ].map((feature, index) => (
              <div
                key={index}
                className="group bg-white dark:bg-black p-8 rounded-2xl shadow-xl transform hover:-translate-y-3 transition-all duration-300 border-4 border-yellow-400 dark:border-yellow-500 hover:border-black dark:hover:border-white"
              >
                <div className={`w-20 h-20 ${feature.color} rounded-2xl flex items-center justify-center mb-6 transform group-hover:scale-110 group-hover:rotate-6 transition-all duration-300`}>
                  <span className="text-5xl">{feature.icon}</span>
                </div>
                <h3 className="text-2xl font-black mb-4 text-black dark:text-yellow-400">
                  {feature.title}
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-lg">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-20 bg-white dark:bg-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-6xl font-black text-black dark:text-yellow-400 mb-6">
              How It Works
            </h2>
            <p className="text-2xl text-gray-700 dark:text-gray-300 max-w-3xl mx-auto">
              Get hired in 4 simple steps
            </p>
          </div>

          <div className="relative">
            {/* Connection Line */}
            <div className="hidden md:block absolute top-1/2 left-0 right-0 h-2 bg-yellow-400 dark:bg-yellow-500 transform -translate-y-1/2 -z-10"></div>

            <div className="grid md:grid-cols-4 gap-8">
              {[
                {
                  step: '01',
                  title: 'Sign Up',
                  description: 'Create your free account in seconds',
                  icon: '👤',
                },
                {
                  step: '02',
                  title: 'Browse Jobs',
                  description: 'Find jobs that match your interests',
                  icon: '💼',
                },
                {
                  step: '03',
                  title: 'Upload CV',
                  description: 'Let AI analyze your qualifications',
                  icon: '📤',
                },
                {
                  step: '04',
                  title: 'Get Hired',
                  description: 'Receive interview invitations',
                  icon: '🎉',
                },
              ].map((step, index) => (
                <div key={index} className="relative animate-slide-up" style={{animationDelay: `${index * 0.1}s`}}>
                  <div className="bg-white dark:bg-black p-8 rounded-2xl shadow-xl border-4 border-yellow-400 dark:border-yellow-500 hover:border-black dark:hover:border-white transform hover:-translate-y-3 transition-all duration-300">
                    <div className="w-20 h-20 bg-yellow-400 dark:bg-yellow-500 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-black dark:border-white text-4xl">
                      {step.icon}
                    </div>
                    <div className="text-6xl font-black text-yellow-400/20 dark:text-yellow-500/20 mb-4 text-center">
                      {step.step}
                    </div>
                    <h3 className="text-2xl font-black text-black dark:text-yellow-400 mb-4 text-center">
                      {step.title}
                    </h3>
                    <p className="text-gray-700 dark:text-gray-300 text-center font-semibold">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600 dark:from-yellow-500 dark:via-yellow-600 dark:to-yellow-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-6xl font-black text-black mb-6">
              What Users Say
            </h2>
            <p className="text-2xl text-black/80 max-w-3xl mx-auto font-bold">
              Join thousands of satisfied job seekers
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                name: 'Sarah Johnson',
                role: 'Software Developer',
                image: '👩‍💻',
                text: 'CV Checker helped me land my dream job at a top tech company! The AI matching was spot on.',
                rating: 5,
              },
              {
                name: 'Michael Chen',
                role: 'Marketing Manager',
                image: '👨‍💼',
                text: 'The automated CV analysis saved me so much time. I got 3 interview calls within a week!',
                rating: 5,
              },
              {
                name: 'Emily Davis',
                role: 'Product Designer',
                image: '👩‍🎨',
                text: 'Best job platform I\'ve used. The interface is beautiful and the AI actually works!',
                rating: 5,
              },
            ].map((testimonial, index) => (
              <div
                key={index}
                className="bg-black dark:bg-white p-8 rounded-2xl shadow-2xl transform hover:-translate-y-3 transition-all duration-300 border-4 border-black dark:border-white"
              >
                <div className="flex items-center mb-6">
                  <div className="w-16 h-16 bg-yellow-400 dark:bg-yellow-500 rounded-full flex items-center justify-center text-3xl border-4 border-white dark:border-black">
                    {testimonial.image}
                  </div>
                  <div className="ml-4">
                    <h4 className="text-xl font-black text-yellow-400 dark:text-black">{testimonial.name}</h4>
                    <p className="text-yellow-400/70 dark:text-black/70 font-bold">{testimonial.role}</p>
                  </div>
                </div>
                <p className="text-yellow-400/90 dark:text-black/90 text-lg mb-4 font-semibold">
                  "{testimonial.text}"
                </p>
                <div className="flex gap-1">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <span key={i} className="text-2xl">⭐</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us Section */}
      <section className="py-20 bg-white dark:bg-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-6xl font-black text-black dark:text-yellow-400 mb-8">
                Why Choose CV Checker?
              </h2>
              <div className="space-y-6">
                {[
                  { icon: '⚡', title: 'Lightning Fast', text: 'Get CV analysis results in seconds, not days' },
                  { icon: '🎯', title: '98% Accuracy', text: 'Our AI provides incredibly accurate job matching' },
                  { icon: '🔒', title: 'Secure & Private', text: 'Your data is encrypted and never shared' },
                  { icon: '💯', title: 'Free to Use', text: 'No hidden fees, completely free for job seekers' },
                ].map((item, index) => (
                  <div key={index} className="flex items-start gap-4 p-6 bg-gray-50 dark:bg-gray-900 rounded-2xl border-2 border-yellow-400 dark:border-yellow-500 hover:border-black dark:hover:border-white transition-all duration-300">
                    <div className="w-14 h-14 bg-yellow-400 dark:bg-yellow-500 rounded-xl flex items-center justify-center text-3xl flex-shrink-0">
                      {item.icon}
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-black dark:text-yellow-400 mb-2">{item.title}</h3>
                      <p className="text-gray-700 dark:text-gray-300 text-lg font-semibold">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              <div className="bg-gradient-to-br from-yellow-400 to-yellow-600 dark:from-yellow-500 dark:to-yellow-700 p-12 rounded-3xl shadow-2xl border-4 border-black dark:border-white transform hover:rotate-2 transition-all duration-300">
                <div className="text-8xl mb-6 text-center">🚀</div>
                <h3 className="text-4xl font-black text-black mb-4 text-center">Ready to Launch Your Career?</h3>
                <p className="text-black/80 text-xl text-center font-bold mb-8">Join thousands of successful candidates today!</p>
                <Link
                  href="/register"
                  className="block w-full px-8 py-5 bg-black dark:bg-white text-yellow-400 dark:text-black text-xl font-black rounded-xl hover:bg-gray-900 dark:hover:bg-gray-100 transition-all duration-300 shadow-xl text-center"
                >
                  Start Now - It's Free! →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-black dark:bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="text-8xl mb-8">🎯</div>
          <h2 className="text-6xl font-black text-yellow-400 dark:text-black mb-6">
            Ready to Get Started?
          </h2>
          <p className="text-2xl text-yellow-400/80 dark:text-black/80 mb-12 font-bold">
            Create your account now and find your perfect job match in minutes!
          </p>
          <div className="flex flex-col sm:flex-row gap-6 justify-center">
            <Link
              href="/register"
              className="px-12 py-6 bg-yellow-400 dark:bg-yellow-500 text-black text-xl font-black rounded-xl hover:bg-yellow-500 dark:hover:bg-yellow-400 transition-all duration-300 shadow-2xl transform hover:-translate-y-2 border-4 border-yellow-400 dark:border-yellow-500"
            >
              Sign Up Free →
            </Link>
            <Link
              href="/jobs"
              className="px-12 py-6 border-4 border-yellow-400 dark:border-black text-yellow-400 dark:text-black text-xl font-black rounded-xl hover:bg-yellow-400 dark:hover:bg-black hover:text-black dark:hover:text-yellow-400 transition-all duration-300 transform hover:-translate-y-2"
            >
              Browse Jobs
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white dark:bg-black border-t-4 border-yellow-400 dark:border-yellow-500 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-yellow-400 dark:bg-yellow-500 rounded-xl flex items-center justify-center">
                  <span className="text-black font-black text-xl">CV</span>
                </div>
                <h3 className="text-2xl font-black text-black dark:text-yellow-400">CV Checker</h3>
              </div>
              <p className="text-gray-600 dark:text-gray-400 font-semibold">
                AI-powered job matching platform helping thousands find their dream careers.
              </p>
            </div>
            <div>
              <h4 className="text-xl font-black text-black dark:text-yellow-400 mb-4">Quick Links</h4>
              <ul className="space-y-2">
                <li><Link href="/jobs" className="text-gray-600 dark:text-gray-400 hover:text-yellow-400 transition-colors font-bold">Browse Jobs</Link></li>
                <li><Link href="/register" className="text-gray-600 dark:text-gray-400 hover:text-yellow-400 transition-colors font-bold">Sign Up</Link></li>
                <li><Link href="/login" className="text-gray-600 dark:text-gray-400 hover:text-yellow-400 transition-colors font-bold">Login</Link></li>
                <li><Link href="/admin/login" className="text-gray-600 dark:text-gray-400 hover:text-yellow-400 transition-colors font-bold">Admin</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xl font-black text-black dark:text-yellow-400 mb-4">Features</h4>
              <ul className="space-y-2 text-gray-600 dark:text-gray-400 font-bold">
                <li>• AI CV Analysis</li>
                <li>• Smart Matching</li>
                <li>• Auto Emails</li>
                <li>• Secure Storage</li>
              </ul>
            </div>
            <div>
              <h4 className="text-xl font-black text-black dark:text-yellow-400 mb-4">Contact</h4>
              <ul className="space-y-2 text-gray-600 dark:text-gray-400 font-bold">
                <li>📧 support@cvchecker.com</li>
                <li>📱 +1 (555) 123-4567</li>
                <li>📍 San Francisco, CA</li>
              </ul>
            </div>
          </div>
          <div className="border-t-2 border-yellow-400 dark:border-yellow-500 pt-8 text-center">
            <p className="text-gray-600 dark:text-gray-400 font-bold">
              © 2025 CV Checker. All rights reserved. Made with ❤️ and 🤖
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
