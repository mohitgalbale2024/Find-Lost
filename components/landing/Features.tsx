"use client";

import { motion } from "framer-motion";
import { Search, Zap, Shield, Users, Sparkles, MapPin } from "lucide-react";

const features = [
  {
    icon: <Search className="h-10 w-10 text-blue-500" />,
    title: "Smart Matching",
    description: "AI-powered matching algorithm that finds the perfect match for lost and found items in seconds.",
  },
  {
    icon: <Zap className="h-10 w-10 text-purple-500" />,
    title: "Lightning Fast",
    description: "Report items in under a minute and get notifications when matches are found immediately.",
  },
  {
    icon: <Shield className="h-10 w-10 text-green-500" />,
    title: "Secure & Verified",
    description: "All users are verified and transactions are secure with our encrypted platform.",
  },
  {
    icon: <Users className="h-10 w-10 text-orange-500" />,
    title: "Community Driven",
    description: "Join thousands of users helping each other find their lost belongings every day.",
  },
  {
    icon: <Sparkles className="h-10 w-10 text-pink-500" />,
    title: "AI Description",
    description: "Generate detailed item descriptions automatically using AI image recognition.",
  },
  {
    icon: <MapPin className="h-10 w-10 text-cyan-500" />,
    title: "Location Based",
    description: "Find items reported in your area with our geolocation search and filtering.",
  },
];

export default function Features() {
  return (
    <section id="features" className="py-24 bg-gradient-to-b from-background to-secondary/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">
            Powerful Features
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Everything you need to find your lost items quickly and easily
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              whileHover={{ y: -8 }}
              className="p-8 rounded-2xl bg-white/80 dark:bg-black/50 backdrop-blur-lg border border-border shadow-lg"
            >
              <div className="mb-4">{feature.icon}</div>
              <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
