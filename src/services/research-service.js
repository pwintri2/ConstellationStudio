import { LEARNING_SOURCES } from "../data/learning-sources.js";

export function getLearningLens() {
  return {
    updated: "22 August 2026",
    introduction:
      "Family-systems theory is broader than family constellation work. These sources do not all agree. Some studies report benefits, while reviews describe the evidence as limited, low quality, or very uncertain.",
    boundary:
      "No source here establishes hidden family facts, another person’s inner experience, or a replacement for professional care.",
    sections: [
      {
        title: "Family systems as a lens",
        text: "Systems language can invite attention to relationships, context, and recurring interaction patterns. In this app it is used as a reflective vocabulary, not as proof that a symbolic board reveals causes or facts.",
      },
      {
        title: "Constellation work and its claims",
        text: "Family constellation practice is often associated with Bert Hellinger. Its traditions include broad claims that are debated and should not be treated as established psychological knowledge.",
      },
      {
        title: "What remains uncertain",
        text: "Published studies are few and heterogeneous. Reported benefits can coexist with bias, limited follow-up, uncertain mechanisms, and possible adverse effects. This tool therefore stays in the realm of voluntary metaphorical reflection.",
      },
    ],
    sources: LEARNING_SOURCES,
  };
}
