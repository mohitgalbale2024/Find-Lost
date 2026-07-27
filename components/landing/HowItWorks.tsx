"use client";

import { motion } from "framer-motion";
import { MapPin, Search, Handshake } from "lucide-react";

const steps = [
  {
    icon: <MapPin className="h-12 w-12 text-blue-500" />,
    title: "Report an Item",
    description: "Take a photo, describe your lost or found item, and add the location in less than a minute.",
    step: "01",
  },
  {
    icon: <Search className="h-12 w-12 text-purple-500" />,
    title: "AI Matching",
    description: "Our AI engine analyzes thousands of items to find the perfect match for you.",
    step: "02",
  },
  {
    icon: <Handshake className="h-12 w-12 text-green-500" />,
    title: "Get Reunited",
    description: "Get notifications when a match is found and arrange a secure handoff.",
    step: "03",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">
            How It Works
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Three simple steps to reunite with your lost items
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-12">
          {steps.map((step, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.2 }}
              className="text-center"
            >
              <div className="relative inline-block mb-6">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full blur-xl opacity-30" />
                <div className="relative bg-background p-4 rounded-full border border-border shadow-lg">
                  {step.icon}
                </div>
              </div>
              <div className="text-6xl font-bold text-muted-foreground/20 mb-4">{step.step}</div>
              <h3 className="text-xl font-semibold mb-3">{step.title}</h3>
              <p className="text-muted-foreground max-w-sm mx-auto">
                {step.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
