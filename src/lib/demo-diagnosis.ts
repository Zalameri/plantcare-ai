import type { PlantDiagnosis } from "./plant-diagnosis";

/**
 * Sample diagnosis shown when no OPENAI_API_KEY is configured.
 * It is NOT computed from the uploaded photo: the UI labels it clearly as a demo sample.
 */
export const DEMO_DIAGNOSIS: PlantDiagnosis = {
  isPlantImage: true,
  plantSpecies: "Tomato (Solanum lycopersicum)",
  healthStatus: "diseased",
  diseaseName: "Early blight (Alternaria solani)",
  confidence: "medium",
  severity: "moderate",
  summary:
    "Sample report: brown spots with concentric rings on older leaves are the typical sign of early blight, a fungal disease of tomato and potato.",
  symptoms: [
    "Dark brown spots with concentric rings (a target-like pattern) on older leaves",
    "Yellow halo around each spot",
    "Lower leaves yellow and drop first",
    "Spots can also appear on stems and fruit near the stalk",
  ],
  possibleCauses: [
    "Fungus Alternaria solani surviving on plant debris in the soil",
    "Warm, humid weather and long leaf wetness",
    "Water splashing soil onto the lower leaves",
  ],
  treatment: [
    "Remove and bin the most affected leaves; do not compost them",
    "Water at the base of the plant and avoid wetting the leaves",
    "Improve air flow by spacing and pruning the lower branches",
    "If it keeps spreading, ask a local extension service which fungicide is allowed in your area",
  ],
  preventionTips: [
    "Rotate crops: do not plant tomato or potato in the same place every year",
    "Mulch the soil to stop spores splashing onto leaves",
    "Clean up plant debris at the end of the season",
    "Choose varieties with some resistance when available",
  ],
  trustedSources: [
    {
      name: "UC IPM Pest & Disease Guides",
      organization: "University of California Agriculture & Natural Resources",
      url: "https://ipm.ucanr.edu",
      note: "Peer-reviewed symptoms and management guidance for tomato diseases.",
    },
    {
      name: "PlantVillage",
      organization: "Penn State University",
      url: "https://plantvillage.psu.edu",
      note: "Open reference library of labelled plant disease images.",
    },
  ],
};
