import { motion } from 'framer-motion';

export default function LoaderDots() {
  const containerVariants = {
    start: {
      transition: {
        staggerChildren: 0.2,
      },
    },
    end: {
      transition: {
        staggerChildren: 0.2,
      },
    },
  };

  const dotVariants = {
    start: {
      y: "0%",
    },
    end: {
      y: "100%",
    },
  };

  const dotTransition = {
    duration: 0.5,
    repeat: Infinity,
    repeatType: "reverse" as const,
    ease: "easeInOut",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex justify-start mb-4"
    >
      <div className="flex items-start space-x-3 max-w-xs sm:max-w-md lg:max-w-2xl">
        {/* AI Avatar */}
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center text-white text-sm font-medium">
          N
        </div>
        
        {/* Typing indicator */}
        <div className="bg-gray-700 px-5 py-4 rounded-2xl rounded-bl-md border border-gray-600 shadow-lg">
          <motion.div
            className="flex space-x-1"
            variants={containerVariants}
            initial="start"
            animate="end"
          >
            {[0, 1, 2].map((index) => (
              <motion.div
                key={index}
                className="w-2 h-2 bg-gray-400 rounded-full"
                variants={dotVariants}
                transition={dotTransition}
              />
            ))}
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}