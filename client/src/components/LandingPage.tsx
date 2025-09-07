import React from 'react';
import { motion } from 'framer-motion';

interface LandingPageProps {
  onStart2D: () => void;
  onStart3D: () => void;
  onExit: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onStart2D, onStart3D, onExit }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center">
      <div className="text-center space-y-8 max-w-4xl px-8">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          className="space-y-4"
        >
          <h1 className="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500">
            Substrate Paradox
          </h1>
          <p className="text-2xl text-gray-300 font-light">
            A tribute to Lenia and Clusters
          </p>
          <p className="text-lg text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Explore the emergence of artificial life through hybrid particle-life mechanics 
            combined with authentic Lenia cellular automata organisms in dynamic environments.
          </p>
        </motion.div>

        {/* Feature Highlights */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.5 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 text-gray-300"
        >
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-lg p-6 border border-gray-700">
            <div className="text-blue-400 text-4xl mb-3">🦠</div>
            <h3 className="text-xl font-semibold mb-2">Living Patterns</h3>
            <p className="text-sm text-gray-400">
              Authentic Lenia cellular automata with organic evolution and movement
            </p>
          </div>
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-lg p-6 border border-gray-700">
            <div className="text-purple-400 text-4xl mb-3">⚛️</div>
            <h3 className="text-xl font-semibold mb-2">Particle Physics</h3>
            <p className="text-sm text-gray-400">
              Interactive particle systems with emergent behaviors and formations
            </p>
          </div>
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-lg p-6 border border-gray-700">
            <div className="text-green-400 text-4xl mb-3">🌍</div>
            <h3 className="text-xl font-semibold mb-2">Dynamic Environment</h3>
            <p className="text-sm text-gray-400">
              Land/water terrain affects movement and organism interactions
            </p>
          </div>
        </motion.div>

        {/* Navigation Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 1 }}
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

        {/* Performance Notice */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 1.5 }}
          className="text-sm text-gray-500 bg-gray-800/30 rounded-lg p-4 border border-gray-700"
        >
          <p>🚀 <strong>Performance Optimized:</strong> Uses GPU-accelerated rendering for smooth 60fps simulation</p>
          <p className="mt-1">💡 <strong>Tips:</strong> Click to create force pulses • Press R to randomize • Press O to reset</p>
        </motion.div>
      </div>
    </div>
  );
};