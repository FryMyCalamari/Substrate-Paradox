import React from 'react';
import { motion } from 'framer-motion';

interface LandingPageProps {
  onStart2D: () => void;
  onStart3D: () => void;
  onExit: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onStart2D, onStart3D, onExit }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex flex-col items-center justify-center relative">
      <div className="text-center space-y-8 max-w-4xl px-8 flex-grow flex flex-col justify-center">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          className="space-y-4"
        >
          <h1 className="text-7xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500" style={{ fontFamily: 'Orbitron, sans-serif' }}>
            Substrate Paradox
          </h1>
          <p className="text-2xl text-gray-300 font-light">
            A tribute to Lenia and Clusters
          </p>
          <p className="text-lg text-gray-400 italic">
            my first experiment using AI to make an experiment
          </p>
        </motion.div>

        {/* Navigation Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.5 }}
          className="space-y-6"
        >
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <motion.button
              whileHover={{ scale: 1.05, boxShadow: "0 0 25px rgba(59, 130, 246, 0.5)" }}
              whileTap={{ scale: 0.95 }}
              onClick={onStart2D}
              className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold py-4 px-8 rounded-lg transition-all duration-300 shadow-lg min-w-[200px]"
            >
              🔬 Start 2D Experiment
            </motion.button>
            
            <motion.button
              whileHover={{ scale: 1.05, boxShadow: "0 0 25px rgba(147, 51, 234, 0.5)" }}
              whileTap={{ scale: 0.95 }}
              onClick={onStart3D}
              className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-semibold py-4 px-8 rounded-lg transition-all duration-300 shadow-lg min-w-[200px]"
            >
              🌌 Start 3D Experiment
            </motion.button>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onExit}
            className="text-gray-400 hover:text-gray-300 transition-colors duration-300 underline"
          >
            Exit
          </motion.button>
        </motion.div>
      </div>
      
      {/* Copyright Footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1 }}
        className="absolute bottom-6 text-center w-full text-sm text-gray-500"
      >
        © glass-box-labs
      </motion.div>
    </div>
  );
};