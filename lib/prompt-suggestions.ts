export type PromptSuggestion = {
  label: string
  prompt: string
  askUserFirst?: boolean
}

export const promptSuggestions: PromptSuggestion[] = [
  {
    label: "Explore a new idea",
    prompt:
      "Teach me an interesting idea from science or technology in a clear, memorable way, with one real-world example.",
  },
  {
    label: "Write something fun",
    prompt:
      "Write a playful, original short story about an unexpected discovery. Keep it under 300 words.",
  },
  {
    label: "Plan a focused week",
    prompt:
      "Help me plan a balanced, productive week, then make a practical schedule.",
    askUserFirst: true,
  },
  {
    label: "Turn notes into action",
    prompt:
      "Help me turn a messy set of notes into clear priorities and next steps. Ask me to share the notes first.",
  },
  {
    label: "Find a quick recipe",
    prompt:
      "Suggest a tasty weeknight meal that takes about 30 minutes.",
    askUserFirst: true,
  },
  {
    label: "Learn in five minutes",
    prompt:
      "Teach me a useful skill or concept in a five-minute lesson, then give me a small exercise to try.",
  },
  {
    label: "Compare two choices",
    prompt:
      "Help me compare two options I’m considering, then give me a concise pros-and-cons table.",
    askUserFirst: true,
  },
  {
    label: "Get help with code",
    prompt:
      "Help me debug or improve a piece of code. Ask me to share the code and explain what I expected to happen.",
  },
  {
    label: "Explore a repository",
    prompt: "What are the GitHub stats for vercel/ai?",
  },
  {
    label: "Catch up on tech",
    prompt:
      "Search the web for a recent development in AI and explain why it matters in simple terms.",
  },
  {
    label: "Plan a relaxing trip",
    prompt:
      "Help me plan a relaxing weekend trip.",
    askUserFirst: true,
  },
  {
    label: "Practice a language",
    prompt:
      "Help me practice a language conversation and gently correct my mistakes.",
    askUserFirst: true,
  },
]

export function getProjectSourcePromptSuggestions(hasReadySources: boolean) {
  if (!hasReadySources) {
    return [
      {
        label: "Summarize a source",
        prompt:
          "Summarize the uploaded project sources. If there are none yet, tell me how to add one.",
      },
      {
        label: "Find action items",
        prompt:
          "List explicit decisions and action items in the project sources. Don't guess missing owners or dates.",
      },
      {
        label: "Compare sources",
        prompt:
          "Compare the uploaded project sources. If there is only one, identify its main claims; if there are none, ask me to add a source.",
      },
      {
        label: "Build a topic overview",
        prompt:
          "Create a concise topic overview from the uploaded project sources and cite filenames.",
      },
    ]
  }

  return [
    {
      label: "Summarize a source",
      prompt:
        "Summarize the project sources, then list their key ideas and useful takeaways.",
    },
    {
      label: "Find action items",
      prompt:
        "Find explicit decisions and action items across my project sources. Name each source and don't guess missing owners or dates.",
    },
    {
      label: "Compare sources",
      prompt:
        "Compare the project sources and point out agreements, conflicts, and missing information with filenames.",
    },
    {
      label: "Build a topic overview",
      prompt:
        "Create a concise topic overview from my project sources and cite filenames for each point.",
    },
  ]
}

export function getFreshPromptSuggestions(count = 4) {
  const shuffled = [...promptSuggestions]

  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ]
  }

  return shuffled.slice(0, count)
}
