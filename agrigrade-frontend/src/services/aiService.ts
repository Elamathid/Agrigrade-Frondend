import { mockRepository } from './mockRepository';
import { AiAnalysis, AiCertificate, QualityGrade, InspectionRecord, DiseaseDetectionResult } from '../types/ai';
import { MediaAsset } from '../types/batch';
import { batchService } from './batchService';

const delay = (ms: number = 400) => new Promise((res) => setTimeout(res, ms));

const CROP_DISEASE_DATABASE: Record<string, {
  diseaseName: string;
  scientificName: string;
  symptoms: string[];
  affectedPart: string;
  organicRemedy: string;
  chemicalTreatment: string;
  preventionAdvisory: string;
}> = {
  Banana: {
    diseaseName: 'Yellow Sigatoka Leaf Spot',
    scientificName: 'Mycosphaerella musicola',
    symptoms: [
      'Pale yellow streaks parallel to leaf veins',
      'Dark brown necrotic centers with yellow chlorotic halo',
      'Premature leaf drying and reduced photosynthetic area',
    ],
    affectedPart: 'Middle & lower foliage leaves',
    organicRemedy:
      'Apply cold-pressed Neem Oil (0.5% v/v) combined with garlic extract at 7-day intervals. Prune and burn affected lower leaves to lower spore inoculum density.',
    chemicalTreatment:
      'Propiconazole 25% EC (1 ml/L of water) or Copper Oxychloride 50% WP (2.5 g/L). Alternate systemic and contact fungicides to prevent resistant fungal strains.',
    preventionAdvisory:
      'Maintain optimal field drainage, avoid overly dense sucker spacing, and clear leaf debris immediately post-harvest.',
  },
  Tomato: {
    diseaseName: 'Early Blight Target Spot',
    scientificName: 'Alternaria solani',
    symptoms: [
      'Concentric ring lesions creating target-board appearance',
      'Chlorotic yellowing around leaf lesions',
      'Stem collar rot and premature foliage dropping',
    ],
    affectedPart: 'Foliage leaves & stem nodes',
    organicRemedy:
      'Spray Bio-fungicide Trichoderma viride (5 g/L) or fermented Panchagavya solution (3% v/v) during high humidity spells.',
    chemicalTreatment:
      'Mancozeb 75% WP (2 g/L of water) or Chlorothalonil 75% WP (2 g/L) at 10–14 day intervals.',
    preventionAdvisory:
      'Rotate crops with non-solanaceous species (e.g. legumes), use disease-free certified hybrid seed, and avoid overhead irrigation.',
  },
  Mango: {
    diseaseName: 'Anthracnose Leaf & Blossom Spot',
    scientificName: 'Colletotrichum gloeosporioides',
    symptoms: [
      'Black angular leaf spots on young foliage',
      'Blossom blight and inflorescence drop',
      'Dark tear-stain lesions on developing fruits',
    ],
    affectedPart: 'Young leaves, inflorescence & fruit surface',
    organicRemedy:
      'Spray Bio-control agent Pseudomonas fluorescens (10 g/L) and prune dense inner canopy branches to maximize sunlight penetration.',
    chemicalTreatment:
      'Carbendazim 50% WP (1 g/L) or Azoxystrobin 23% SC (1 ml/L) prior to flowering and fruit set.',
    preventionAdvisory:
      'Collect and burn fallen leaves, maintain orchard sanitation, and prevent waterlogging around tree trunks.',
  },
  Onion: {
    diseaseName: 'Purple Blotch Foliage Blight',
    scientificName: 'Alternaria porri',
    symptoms: [
      'Small water-soaked spots developing on tubular leaves',
      'Purplish-brown elliptical centers with yellow margin',
      'Leaf tip dieback and stalk collapse',
    ],
    affectedPart: 'Tubular leaf blades & seed stalks',
    organicRemedy:
      'Apply Neem seed kernel extract (NSKE 5%) or copper sulfate spray during early rainy monsoon spells.',
    chemicalTreatment:
      'Mancozeb 75% WP (2.5 g/L) or Difenoconazole 25% EC (1 ml/L) at first symptom appearance.',
    preventionAdvisory:
      'Avoid excessive nitrogen fertilization, ensure field drainage, and maintain recommended plant spacing.',
  },
  Brinjal: {
    diseaseName: 'Phomopsis Leaf Blight & Rot',
    scientificName: 'Phomopsis vexans',
    symptoms: [
      'Circular brown leaf spots with pale centers',
      'Stem collar constriction',
      'Sunken soft fruit rot with pycnidia dots',
    ],
    affectedPart: 'Lower foliage leaves & fruit collar',
    organicRemedy:
      'Apply Trichoderma viride seed and soil treatment. Spray 3% Panchagavya solution bi-weekly.',
    chemicalTreatment:
      'Zineb 75% WP (2 g/L) or Copper Hydroxide 77% WP (2 g/L).',
    preventionAdvisory:
      'Destroy infected crop residues post-harvest and follow a 2-year non-solanaceous crop rotation schedule.',
  },
};

import { apiClient } from './apiClient';

export const aiService = {
  async getAnalysisByBatchId(batchId: number): Promise<AiAnalysis | null> {
    try {
      const resp = await apiClient.get<any>(`/batches/${batchId}/ai-analysis`);
      if (resp) {
        const certNumber = resp.certificate?.certificateNumber;
        const certStatus = resp.certificate?.status;
        const qualityScore = resp.aiAnalysis?.qualityScore || 95.0;
        const assignedGrade: QualityGrade = (resp.aiAnalysis?.qualityGrade as QualityGrade) || 'GRADE_A_PREMIUM';

        const result: AiAnalysis = {
          id: batchId,
          batchId,
          inspectionNumber: 1,
          modelCode: 'AGRI_VISION_V1',
          analysisType: 'FULL_INSPECTION',
          startedAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
          status: resp.aiAnalysis?.status || 'COMPLETED',
          overallConfidence: resp.classification?.confidenceScore || 95.0,
          cropMatchValid: resp.classification?.isMatch !== false,
          detectedCropName: resp.classification?.detectedCropName || 'Tomato',
          qualityResult: {
            id: batchId,
            analysisId: batchId,
            assignedGrade,
            qualityScore,
            moisturePercent: 12.5,
            uniformityScore: 94.0,
            colorPurityScore: 96.0,
            defects: [],
            calculatedAt: new Date().toISOString(),
          },
        };
        return result;
      }
    } catch (e) {
      console.warn('Backend AI analysis not found for batch:', batchId);
      const token = localStorage.getItem('AGRIGRADE_ACCESS_TOKEN');
      if (token) {
        return null;
      }
    }
    const token = localStorage.getItem('AGRIGRADE_ACCESS_TOKEN');
    if (token) {
      return null;
    }
    const state = mockRepository.getState();
    return state.analyses.find((a) => a.batchId === batchId) || null;
  },

  async getInspectionHistory(batchId: number): Promise<InspectionRecord[]> {
    await delay(300);
    const state = mockRepository.getState();
    const history = state.inspectionHistory || [];
    return history
      .filter((h) => h.batchId === batchId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  async detectDisease(
    cropName: string,
    evidencePhotos: MediaAsset[],
    options?: {
      simulateLowConfidence?: boolean;
      simulateHealthy?: boolean;
      simulateUnableToIdentify?: boolean;
    }
  ): Promise<DiseaseDetectionResult> {
    await delay(1200); // Realistic AI computer vision latency

    const now = new Date();
    const id = Date.now();
    const analysisCode = `PATH-SCAN-${cropName.toUpperCase().substring(0, 3)}-${Math.floor(1000 + Math.random() * 9000)}`;

    if (options?.simulateLowConfidence) {
      const result: DiseaseDetectionResult = {
        id,
        cropName,
        analysisCode,
        timestamp: now.toISOString(),
        status: 'LOW_CONFIDENCE',
        overallRisk: 'LOW',
        rejectionReason:
          'Image lighting or focus blur is below confidence threshold (80%). Unable to segment pathogen lesions with high certainty.',
        evidencePhotos,
      };
      mockRepository.updateState((draft) => {
        if (!draft.diseaseDetections) draft.diseaseDetections = [];
        draft.diseaseDetections.unshift(result);
      });
      return result;
    }

    if (options?.simulateUnableToIdentify) {
      const result: DiseaseDetectionResult = {
        id,
        cropName,
        analysisCode,
        timestamp: now.toISOString(),
        status: 'UNABLE_TO_IDENTIFY',
        overallRisk: 'NONE',
        rejectionReason:
          'Evidence provided does not show recognized foliage leaf patterns or clear pathological symptoms for ' +
          cropName +
          '.',
        evidencePhotos,
      };
      mockRepository.updateState((draft) => {
        if (!draft.diseaseDetections) draft.diseaseDetections = [];
        draft.diseaseDetections.unshift(result);
      });
      return result;
    }

    if (options?.simulateHealthy) {
      const result: DiseaseDetectionResult = {
        id,
        cropName,
        analysisCode,
        timestamp: now.toISOString(),
        status: 'HEALTHY',
        overallRisk: 'NONE',
        confidenceScore: 96.4,
        severityPercent: 0,
        affectedPlantPart: 'Foliage & leaves appear healthy',
        detectedSymptoms: ['No chlorosis or necrotic lesions detected', 'Uniform leaf green color', 'Normal tissue structure'],
        preventionAdvisory:
          'Foliage appears clean and healthy. Continue regular field monitoring and balanced fertilization.',
        evidencePhotos,
      };
      mockRepository.updateState((draft) => {
        if (!draft.diseaseDetections) draft.diseaseDetections = [];
        draft.diseaseDetections.unshift(result);
      });
      return result;
    }

    // Default: Deterministic disease identification based on crop type
    const dbEntry = CROP_DISEASE_DATABASE[cropName] || CROP_DISEASE_DATABASE['Banana'];

    const result: DiseaseDetectionResult = {
      id,
      cropName,
      analysisCode,
      timestamp: now.toISOString(),
      status: 'COMPLETED',
      overallRisk: 'MEDIUM',
      primaryDiseaseName: dbEntry.diseaseName,
      scientificName: dbEntry.scientificName,
      confidenceScore: 92.8,
      severityPercent: 18.5,
      affectedPlantPart: dbEntry.affectedPart,
      detectedSymptoms: dbEntry.symptoms,
      organicRemedy: dbEntry.organicRemedy,
      chemicalTreatment: dbEntry.chemicalTreatment,
      preventionAdvisory: dbEntry.preventionAdvisory,
      evidencePhotos,
    };

    mockRepository.updateState((draft) => {
      if (!draft.diseaseDetections) draft.diseaseDetections = [];
      draft.diseaseDetections.unshift(result);
    });

    return result;
  },

  async runBatchAnalysis(
    batchId: number,
    options?: {
      simulateMismatch?: boolean;
      simulateLowConfidence?: boolean;
      selectedPhotos?: MediaAsset[];
      selectedVideo?: MediaAsset;
    }
  ): Promise<AiAnalysis> {
    try {
      const payload = {
        sampleSize: 10,
        notes: 'AI inspection request',
        simulateCropMismatch: options?.simulateMismatch || false,
        simulateLowConfidence: options?.simulateLowConfidence || false,
      };
      const resp = await apiClient.post<any>(`/batches/${batchId}/ai-analysis`, payload);
      if (resp) {
        const assignedGrade: QualityGrade = (resp.aiAnalysis?.qualityGrade as QualityGrade) || 'GRADE_A_PREMIUM';
        const qualityScore = resp.aiAnalysis?.qualityScore || 95.0;
        const certNumber = resp.certificate?.certificateNumber;

        const analysisResult: AiAnalysis = {
          id: batchId,
          batchId,
          inspectionNumber: 1,
          modelCode: 'AGRI_VISION_V1',
          analysisType: 'FULL_INSPECTION',
          startedAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
          status: resp.aiAnalysis?.status || 'COMPLETED',
          overallConfidence: resp.classification?.confidenceScore || 95.0,
          cropMatchValid: resp.classification?.isMatch !== false,
          detectedCropName: resp.classification?.detectedCropName || 'Tomato',
          qualityResult: {
            id: batchId,
            analysisId: batchId,
            assignedGrade,
            qualityScore,
            moisturePercent: 12.5,
            uniformityScore: 94.0,
            colorPurityScore: 96.0,
            defects: [],
            calculatedAt: new Date().toISOString(),
          },
        };

        if (certNumber) {
          const newCert: AiCertificate = {
            id: Date.now(),
            certificateNumber: certNumber,
            batchId,
            cropName: resp.classification?.detectedCropName || 'Crop',
            varietyName: 'Standard',
            harvestDate: new Date().toISOString().split('T')[0],
            inspectionDate: new Date().toISOString().split('T')[0],
            cropAgeDays: 2,
            qualityGrade: assignedGrade,
            qualityScore,
            estimatedRemainingDays: 8,
            digitalSignature: resp.certificate?.digitalSignature || 'SIG-VALID',
            status: 'ISSUED',
            issuedAt: resp.certificate?.issuedAt || new Date().toISOString(),
          };

          mockRepository.updateState((draft) => {
            const existingIdx = draft.analyses.findIndex((a) => a.batchId === batchId);
            if (existingIdx >= 0) draft.analyses[existingIdx] = analysisResult;
            else draft.analyses.unshift(analysisResult);

            const existingCertIdx = draft.certificates.findIndex((c) => c.batchId === batchId);
            if (existingCertIdx >= 0) draft.certificates[existingCertIdx] = newCert;
            else draft.certificates.unshift(newCert);

            const b = draft.batches.find((x) => x.id === batchId);
            if (b) {
              b.status = 'AI_GRADED';
              b.updatedAt = new Date().toISOString();
            }
          });
        }

        return analysisResult;
      }
    } catch (e: any) {
      console.warn('Backend AI analysis error:', e);
      if (e?.response?.data?.message) {
        throw new Error(e.response.data.message);
      }
      throw e;
    }
    let batch = await batchService.getBatchById(batchId);
    if (!batch) {
      const state = mockRepository.getState();
      batch = state.batches.find((b) => b.id === batchId) || null;
    }
    if (!batch) throw new Error('Batch not found for AI analysis');

    const state = mockRepository.getState();

    const now = new Date();
    const harvest = new Date(batch.harvestDate);
    const cropAgeDays = Math.max(0, Math.floor((now.getTime() - harvest.getTime()) / (1000 * 3600 * 24)));

    const photosUsed = options?.selectedPhotos || batch.photos || [];
    const videoUsed = options?.selectedVideo || batch.video;

    const currentHistory = state.inspectionHistory
      ? state.inspectionHistory.filter((h) => h.batchId === batchId)
      : [];
    const nextInspectionNumber = currentHistory.length + 1;

    if (options?.simulateMismatch) {
      const mismatchAnalysis: AiAnalysis = {
        id: 700 + Date.now() % 1000,
        batchId,
        inspectionNumber: nextInspectionNumber,
        modelCode: 'AGRI_VISION_MULTI_V1',
        analysisType: 'FULL_INSPECTION',
        startedAt: now.toISOString(),
        completedAt: now.toISOString(),
        status: 'CROP_MISMATCH',
        overallConfidence: 42.0,
        cropMatchValid: false,
        detectedCropName: 'Tomato',
        rejectionReason: `Uploaded evidence appears to be a Tomato sample, but selected crop is ${batch.cropName}. Grading halted.`,
        evidenceUsedPhotos: photosUsed,
        evidenceUsedVideo: videoUsed,
      };

      mockRepository.updateState((draft) => {
        const existingIdx = draft.analyses.findIndex((a) => a.batchId === batchId);
        if (existingIdx >= 0) draft.analyses[existingIdx] = mismatchAnalysis;
        else draft.analyses.unshift(mismatchAnalysis);

        if (!draft.inspectionHistory) draft.inspectionHistory = [];
        draft.inspectionHistory.unshift({
          id: Date.now(),
          inspectionNumber: nextInspectionNumber,
          batchId,
          inspectionName: `Inspection #${nextInspectionNumber}`,
          timestamp: now.toISOString(),
          status: 'CROP_MISMATCH',
          assignedGrade: 'REJECTED',
          qualityScore: 0,
          confidence: 42.0,
          evidenceUsedPhotos: photosUsed,
          evidenceUsedVideo: videoUsed,
          analysis: mismatchAnalysis,
        });
      });

      return mismatchAnalysis;
    }

    if (options?.simulateLowConfidence) {
      const lowConfAnalysis: AiAnalysis = {
        id: 700 + Date.now() % 1000,
        batchId,
        inspectionNumber: nextInspectionNumber,
        modelCode: 'AGRI_VISION_MULTI_V1',
        analysisType: 'FULL_INSPECTION',
        startedAt: now.toISOString(),
        completedAt: now.toISOString(),
        status: 'LOW_CONFIDENCE',
        overallConfidence: 64.0,
        cropMatchValid: true,
        detectedCropName: batch.cropName,
        rejectionReason: 'Image lighting/blur condition is below confidence threshold (80%). Reliable grade cannot be issued.',
        evidenceUsedPhotos: photosUsed,
        evidenceUsedVideo: videoUsed,
      };

      mockRepository.updateState((draft) => {
        const existingIdx = draft.analyses.findIndex((a) => a.batchId === batchId);
        if (existingIdx >= 0) draft.analyses[existingIdx] = lowConfAnalysis;
        else draft.analyses.unshift(lowConfAnalysis);

        if (!draft.inspectionHistory) draft.inspectionHistory = [];
        draft.inspectionHistory.unshift({
          id: Date.now(),
          inspectionNumber: nextInspectionNumber,
          batchId,
          inspectionName: `Inspection #${nextInspectionNumber}`,
          timestamp: now.toISOString(),
          status: 'LOW_CONFIDENCE',
          assignedGrade: 'REJECTED',
          qualityScore: 0,
          confidence: 64.0,
          evidenceUsedPhotos: photosUsed,
          evidenceUsedVideo: videoUsed,
          analysis: lowConfAnalysis,
        });
      });

      return lowConfAnalysis;
    }

    const baseScore = Math.max(70, 95 - cropAgeDays * 3.5);
    const assignedGrade: QualityGrade =
      baseScore >= 90 ? 'GRADE_A_PREMIUM' : baseScore >= 80 ? 'GRADE_B_STANDARD' : 'GRADE_C_COMMERCIAL';

    const estimatedRemainingDays = Math.max(1, 8 - cropAgeDays);
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + estimatedRemainingDays);

    const completedAnalysis: AiAnalysis = {
      id: 700 + Date.now() % 1000,
      batchId,
      inspectionNumber: nextInspectionNumber,
      modelCode: `AGRI_VISION_${batch.cropName.toUpperCase()}_V1`,
      analysisType: 'FULL_INSPECTION',
      startedAt: now.toISOString(),
      completedAt: now.toISOString(),
      status: 'COMPLETED',
      overallConfidence: 94.8,
      cropMatchValid: true,
      detectedCropName: batch.cropName,
      qualityResult: {
        id: 800 + Date.now() % 1000,
        analysisId: 700 + Date.now() % 1000,
        assignedGrade,
        qualityScore: Math.round(baseScore * 10) / 10,
        moisturePercent: 72.5,
        uniformityScore: 93.0,
        colorPurityScore: 91.5,
        defects: [
          {
            id: 900 + Date.now() % 1000,
            defectType: 'Minor Superficial Mark',
            severityScore: 12.0,
            affectedPercent: 3.5,
          },
        ],
        calculatedAt: now.toISOString(),
      },
      diseaseAnalysis: {
        id: 600 + Date.now() % 1000,
        batchId,
        overallDiseaseRisk: 'LOW',
        findings: [
          {
            id: 650 + Date.now() % 1000,
            diseaseId: 12,
            diseaseName: 'Early Leaf Spot (Minor)',
            confidenceScore: 91.2,
            severityPercent: 2.4,
            preventionText: 'Ensure adequate air circulation and clean farm tools.',
            treatmentText: 'Apply organic copper-based spray if humidity increases.',
            organicRemedy: 'Neem oil spray (0.5% concentration) at 7-day intervals.',
          },
        ],
        evaluatedAt: now.toISOString(),
      },
      shelfLifePrediction: {
        id: 400 + Date.now() % 1000,
        batchId,
        analysisId: 700 + Date.now() % 1000,
        calculatedOn: now.toISOString(),
        harvestDate: batch.harvestDate,
        inspectionDate: now.toISOString().split('T')[0],
        cropAgeDays,
        estimatedRemainingDays,
        estimatedExpiryDate: expiryDate.toISOString().split('T')[0],
        confidence: 93.5,
      },
      pricePrediction: {
        id: 300 + Date.now() % 1000,
        batchId,
        predictedPricePerKg: 27.50,
        priceRangeLow: 25.00,
        priceRangeHigh: 28.50,
        recommendationAdvisory: 'SELL_NOW',
        calculatedAt: now.toISOString(),
      },
      evidenceUsedPhotos: photosUsed,
      evidenceUsedVideo: videoUsed,
    };

    const certNumber = `AGRI-CERT-${now.getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
    const newCert: AiCertificate = {
      id: 900 + Date.now() % 1000,
      certificateNumber: certNumber,
      batchId,
      cropName: batch.cropName,
      varietyName: batch.varietyName,
      harvestDate: batch.harvestDate,
      inspectionDate: now.toISOString().split('T')[0],
      cropAgeDays,
      qualityGrade: assignedGrade,
      qualityScore: completedAnalysis.qualityResult!.qualityScore,
      estimatedRemainingDays,
      digitalSignature: `hash-${batchId}-${Date.now().toString(16)}`,
      status: 'ISSUED',
      issuedAt: now.toISOString(),
    };

    const newInspectionRecord: InspectionRecord = {
      id: Date.now(),
      inspectionNumber: nextInspectionNumber,
      batchId,
      inspectionName: `Inspection #${nextInspectionNumber}`,
      timestamp: now.toISOString(),
      status: 'COMPLETED',
      assignedGrade,
      qualityScore: completedAnalysis.qualityResult!.qualityScore,
      confidence: 94.8,
      evidenceUsedPhotos: photosUsed,
      evidenceUsedVideo: videoUsed,
      analysis: completedAnalysis,
      certificate: newCert,
    };

    mockRepository.updateState((draft) => {
      const existingIdx = draft.analyses.findIndex((a) => a.batchId === batchId);
      if (existingIdx >= 0) draft.analyses[existingIdx] = completedAnalysis;
      else draft.analyses.unshift(completedAnalysis);

      const b = draft.batches.find((x) => x.id === batchId);
      if (b) {
        b.status = 'AI_GRADED';
        b.updatedAt = now.toISOString();
      }

      const existingCertIdx = draft.certificates.findIndex((c) => c.batchId === batchId);
      if (existingCertIdx >= 0) draft.certificates[existingCertIdx] = newCert;
      else draft.certificates.unshift(newCert);

      if (!draft.inspectionHistory) draft.inspectionHistory = [];
      draft.inspectionHistory.unshift(newInspectionRecord);

      draft.notifications.unshift({
        id: Date.now(),
        userId: batch.farmerId,
        title: 'AI Inspection Completed',
        body: `${batch.cropName} (${batch.varietyName}) analyzed. Grade: ${assignedGrade.replace('GRADE_', '').replace('_', ' ')} (${completedAnalysis.qualityResult!.qualityScore}%).`,
        notificationType: 'AI_ANALYSIS_COMPLETE',
        referenceType: 'BATCH',
        referenceId: batchId,
        createdAt: now.toISOString(),
      });
    });

    try {
      await batchService.updateBatchStatus(batchId, 'AI_GRADED');
    } catch (err) {
      console.warn('Failed to update batch status on backend:', err);
    }

    return completedAnalysis;
  },
};
