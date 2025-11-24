import { motion } from 'framer-motion';
import CopyButton from './CopyButton';
import CodeBlock from './CodeBlock';

function CopyButtonDemo() {
  const sampleCode = `function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

console.log(fibonacci(10)); // Output: 55`;

  const sampleText = "This is a sample text that can be copied to the clipboard. The copy button will show a 'Copied!' tooltip when clicked.";

  return (
    <div className="min-h-screen bg-gray-900 p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h1 className="text-3xl font-bold text-white mb-2">Floating Copy Button Demo</h1>
          <p className="text-gray-400">ChatGPT-style copy buttons with sticky positioning and animations</p>
        </motion.div>

        {/* Text Block with Copy Button */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gray-800/50 border border-gray-700 rounded-lg p-6 relative"
        >
          <h2 className="text-xl font-semibold text-white mb-4">Text Block Example</h2>
          <p className="text-gray-300 leading-relaxed mb-4">
            {sampleText}
          </p>
          <div className="absolute top-4 right-4">
            <CopyButton text={sampleText} />
          </div>
        </motion.div>

        {/* Code Block Example */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
        >
          <h2 className="text-xl font-semibold text-white mb-4">Code Block Example</h2>
          <CodeBlock code={sampleCode} language="javascript" />
        </motion.div>

        {/* Multiple Copy Buttons Demo */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-gray-800/50 border border-gray-700 rounded-lg p-6"
        >
          <h2 className="text-xl font-semibold text-white mb-4">Multiple Copy Buttons</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-900/50 rounded border border-gray-600">
              <span className="text-gray-300">Short text example</span>
              <CopyButton text="Short text example" />
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-900/50 rounded border border-gray-600">
              <span className="text-gray-300">Another piece of text to copy</span>
              <CopyButton text="Another piece of text to copy" />
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-900/50 rounded border border-gray-600">
              <span className="text-gray-300">Final example with longer content</span>
              <CopyButton text="Final example with longer content" />
            </div>
          </div>
        </motion.div>

        {/* Features List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="bg-gradient-to-r from-blue-900/20 to-purple-900/20 border border-gray-700 rounded-lg p-6"
        >
          <h2 className="text-xl font-semibold text-white mb-4">Features</h2>
          <div className="grid md:grid-cols-2 gap-4 text-gray-300">
            <ul className="space-y-2">
              <li className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                Sticky positioning (stays visible while scrolling)
              </li>
              <li className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                "Copied!" tooltip with 2-second duration
              </li>
              <li className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                Smooth hover and click animations
              </li>
              <li className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                Icon transitions (Copy → Check mark)
              </li>
            </ul>
            <ul className="space-y-2">
              <li className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                Mobile responsive design
              </li>
              <li className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                Backdrop blur and modern styling
              </li>
              <li className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                Accessible with proper ARIA labels
              </li>
              <li className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                TypeScript support included
              </li>
            </ul>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default CopyButtonDemo;