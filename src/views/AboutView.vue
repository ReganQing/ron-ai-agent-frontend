<template>
  <div class="about-view h-full overflow-y-auto p-6">
    <div class="max-w-4xl mx-auto">
      <h1 class="text-3xl font-bold mb-8 gradient-text">About Ron AI Agent</h1>

      <div class="space-y-6">
        <!-- Project Overview -->
        <div class="bg-secondary-800 rounded-lg p-6 border border-secondary-700">
          <h2 class="text-xl font-semibold mb-4">Project Overview</h2>
          <p class="text-secondary-300 leading-relaxed">
            Ron AI Agent is a modern, intelligent conversational AI interface built with Vue 3, TypeScript, and Three.js.
            It provides real-time streaming conversations with multiple AI models, voice interactions, and stunning 3D visualizations.
          </p>
        </div>

        <!-- Technologies -->
        <div class="bg-secondary-800 rounded-lg p-6 border border-secondary-700">
          <h2 class="text-xl font-semibold mb-4">Technologies</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-secondary-300">
            <div>
              <h3 class="font-medium text-primary-400 mb-2">Frontend</h3>
              <ul class="space-y-1 text-sm">
                <li>• Vue 3 with Composition API</li>
                <li>• TypeScript for type safety</li>
                <li>• Vite 6 for fast development</li>
                <li>• Tailwind CSS for styling</li>
                <li>• Three.js for 3D graphics</li>
                <li>• GreenSock for animations</li>
              </ul>
            </div>
            <div>
              <h3 class="font-medium text-accent-400 mb-2">Features</h3>
              <ul class="space-y-1 text-sm">
                <li>• Real-time streaming responses</li>
                <li>• Voice interactions</li>
                <li>• Multiple AI models</li>
                <li>• Responsive design</li>
                <li>• Session management</li>
                <li>• 3D geometric visualizations</li>
              </ul>
            </div>
          </div>
        </div>

        <!-- API Integration -->
        <div class="bg-secondary-800 rounded-lg p-6 border border-secondary-700">
          <h2 class="text-xl font-semibold mb-4">Backend Integration</h2>
          <p class="text-secondary-300 leading-relaxed">
            This frontend integrates with a Spring Boot backend featuring two main AI models:
          </p>
          <ul class="mt-3 space-y-2 text-secondary-400">
            <li><strong>RonManus:</strong> An intelligent assistant with tool-calling capabilities</li>
            <li><strong>BookApp:</strong> A specialized AI for book recommendations and discussions</li>
          </ul>
        </div>

        <!-- Version Info -->
        <div class="bg-secondary-800 rounded-lg p-6 border border-secondary-700">
          <h2 class="text-xl font-semibold mb-4">Version Information</h2>
          <div class="text-secondary-300">
            <p>Version: 1.0.0</p>
            <p>Build: {{ new Date().toLocaleDateString() }}</p>
            <p class="mt-3 text-sm text-secondary-400">
              A modern AI chat interface with stunning visuals and intelligent interactions.
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.about-view {
  height: 100%;
}
</style>