import { mockRepository } from './mockRepository';
import {
  Market,
  MarketRate,
  MarketRecommendation,
  MarketRecommendationRequest,
  MarketTrendDay,
  SortMode,
} from '../types/market';
import { apiClient } from './apiClient';
import { batchService } from './batchService';

export const CROP_VARIETIES_MAP: Record<string, string[]> = {
  Banana: ['G9 / Grand Naine', 'Nendran', 'Poovan', 'Robusta', 'Rasthali'],
  Onion: ['Small Onion / Shallot', 'Bellary Onion', 'Red Onion'],
  Tomato: ['Hybrid Tomato', 'Country Tomato', 'CO-3 (Hybrid Country)'],
  Mango: ['Alphonso', 'Banganapalli', 'Totapuri', 'Kesar'],
  Beetroot: ['Local Red', 'Hybrid Beetroot'],
};

const VARIETY_GRADE_PRICES: Record<string, Record<string, number>> = {
  'Banana-G9 / Grand Naine': { GRADE_A: 28.5, GRADE_B: 24.5, GRADE_C: 20.0 },
  'Banana-Nendran': { GRADE_A: 44.0, GRADE_B: 38.0, GRADE_C: 31.0 },
  'Banana-Poovan': { GRADE_A: 33.0, GRADE_B: 28.5, GRADE_C: 23.5 },
  'Banana-Robusta': { GRADE_A: 26.0, GRADE_B: 22.0, GRADE_C: 18.0 },
  'Banana-Rasthali': { GRADE_A: 36.0, GRADE_B: 31.0, GRADE_C: 25.5 },
  'Onion-Small Onion / Shallot': { GRADE_A: 48.0, GRADE_B: 41.0, GRADE_C: 34.0 },
  'Onion-Bellary Onion': { GRADE_A: 28.0, GRADE_B: 23.5, GRADE_C: 19.0 },
  'Onion-Red Onion': { GRADE_A: 32.0, GRADE_B: 27.0, GRADE_C: 22.0 },
  'Tomato-Hybrid Tomato': { GRADE_A: 24.0, GRADE_B: 20.0, GRADE_C: 16.0 },
  'Tomato-Country Tomato': { GRADE_A: 22.0, GRADE_B: 18.0, GRADE_C: 14.0 },
  'Tomato-CO-3 (Hybrid Country)': { GRADE_A: 25.5, GRADE_B: 21.0, GRADE_C: 17.0 },
  'Mango-Alphonso': { GRADE_A: 85.0, GRADE_B: 72.0, GRADE_C: 58.0 },
  'Mango-Banganapalli': { GRADE_A: 56.0, GRADE_B: 48.0, GRADE_C: 39.0 },
  'Mango-Totapuri': { GRADE_A: 34.0, GRADE_B: 29.0, GRADE_C: 23.0 },
  'Mango-Kesar': { GRADE_A: 68.0, GRADE_B: 58.0, GRADE_C: 46.0 },
  'Beetroot-Local Red': { GRADE_A: 26.0, GRADE_B: 22.0, GRADE_C: 18.0 },
  'Beetroot-Hybrid Beetroot': { GRADE_A: 30.0, GRADE_B: 25.0, GRADE_C: 20.0 },
};

const DISTRICT_DISTANCES: Record<string, Record<number, number>> = {
  Theni: { 1: 450, 2: 78, 3: 215, 4: 28.5 },
  Dindigul: { 1: 420, 2: 32, 3: 110, 4: 78.0 },
  Coimbatore: { 1: 500, 2: 155, 3: 215, 4: 195.0 },
  Tiruchirappalli: { 1: 320, 2: 120, 3: 15, 4: 215.0 },
  Madurai: { 1: 460, 2: 65, 3: 135, 4: 85.0 },
  Salem: { 1: 340, 2: 145, 3: 140, 4: 230.0 },
};

export const marketService = {
  async getMarkets(): Promise<Market[]> {
    try {
      const data = await apiClient.get<Market[]>('/markets');
      if (Array.isArray(data) && data.length > 0) {
        return data;
      }
    } catch (err) {
      console.warn('Backend /markets API unavailable, using mock repository:', err);
    }
    return mockRepository.getState().markets;
  },

  async getMarketRates(district?: string): Promise<MarketRate[]> {
    try {
      const url = district ? `/markets/rates?district=${encodeURIComponent(district)}` : '/markets/rates';
      const data = await apiClient.get<MarketRate[]>(url);
      if (Array.isArray(data) && data.length > 0) {
        return data;
      }
    } catch (err) {
      console.warn('Backend /markets/rates API unavailable, using mock repository:', err);
    }
    const state = mockRepository.getState();
    if (district) {
      const cleanDist = district.trim().toLowerCase();
      const localMarkets = state.markets.filter(m => m.district.toLowerCase().includes(cleanDist));
      if (localMarkets.length > 0) {
        return localMarkets.map((m, idx) => ({
          id: m.id,
          marketId: m.id,
          marketName: m.name,
          cropName: 'Banana',
          varietyId: 101,
          varietyName: 'G9 / Grand Naine',
          qualityGrade: 'Grade A',
          minPricePerKg: 24.0 + idx * 0.5,
          maxPricePerKg: 31.0 + idx * 0.5,
          modalPricePerKg: 28.5 - idx * 0.7,
          quantityArrivedTons: 85 - idx * 15,
          observedAt: new Date().toISOString(),
        }));
      }
    }
    return state.marketRates;
  },

  async getRecommendationsForBatch(
    batchId: number,
    options?: { sortMode?: SortMode; simulateError?: boolean }
  ): Promise<MarketRecommendation[]> {
    let batch = await batchService.getBatchById(batchId);
    if (!batch) {
      const state = mockRepository.getState();
      batch = state.batches.find((b) => b.id === batchId) || null;
    }
    if (!batch) throw new Error('Batch not found');

    const state = mockRepository.getState();
    const analysis = state.analyses.find((a) => a.batchId === batchId);
    const qualityGrade = analysis?.qualityResult?.assignedGrade.replace(/_/g, ' ') || 'Grade A';

    const recs = await this.getMarketRecommendations(
      {
        cropName: batch.cropName,
        varietyName: batch.varietyName,
        qualityGrade,
        quantityKg: batch.quantity,
        district: batch.harvestLocationDistrict || '',
        harvestDate: batch.harvestDate,
        sortMode: options?.sortMode || 'BEST_NET_REALIZATION',
      },
      options
    );

    recs.forEach((r) => {
      r.batchId = batchId;
    });

    return recs;
  },

  async getMarketRecommendations(
    req: MarketRecommendationRequest,
    options?: { simulateError?: boolean }
  ): Promise<MarketRecommendation[]> {
    if (options?.simulateError) {
      throw new Error('Market data temporarily unavailable.');
    }

    try {
      const backendRecs = await apiClient.post<any[]>('/markets/recommendations', {
        cropName: req.cropName,
        varietyName: req.varietyName,
        qualityGrade: req.qualityGrade,
        quantityKg: req.quantityKg,
        district: req.district,
        harvestDate: req.harvestDate,
        sortMode: req.sortMode || 'BEST_NET_REALIZATION',
      });

      if (Array.isArray(backendRecs) && backendRecs.length > 0) {
        return backendRecs.map((r: any, idx: number) => ({
          id: r.id || 9000 + idx,
          marketId: r.marketId,
          marketName: r.marketName,
          district: r.district,
          cropName: r.cropName,
          varietyName: r.varietyName,
          qualityGrade: r.qualityGrade,
          currentMarketPricePerKg: Number(r.currentMarketPricePerKg),
          distanceKm: Number(r.distanceKm),
          estimatedTravelMinutes: Number(r.estimatedTravelMinutes),
          estimatedTransportCost: Number(r.estimatedTransportCost),
          grossValue: Number(r.grossValue),
          estimatedNetRevenue: Number(r.estimatedNetRevenue),
          recommendationScore: Number(r.recommendationScore),
          rankOrder: r.rankOrder || idx + 1,
          observedAt: r.observedAt || new Date().toISOString(),
          generatedAt: r.generatedAt || new Date().toISOString(),
          priceTrend: (r.priceTrend || []).map((pt: any) => ({
            date: pt.date,
            dateLabel: pt.dateLabel || pt.date,
            pricePerKg: Number(pt.pricePerKg),
          })),
        }));
      }
    } catch (err) {
      console.warn('Backend POST /markets/recommendations failed, using client generator:', err);
    }

    // Client-side recommendation calculation fallback
    const state = mockRepository.getState();

    const key = `${req.cropName}-${req.varietyName}`;
    const gradeKey = req.qualityGrade.toUpperCase().includes('A')
      ? 'GRADE_A'
      : req.qualityGrade.toUpperCase().includes('B')
      ? 'GRADE_B'
      : 'GRADE_C';

    const priceMap = VARIETY_GRADE_PRICES[key] || {
      GRADE_A: 28.0,
      GRADE_B: 23.0,
      GRADE_C: 18.0,
    };
    const basePrice = priceMap[gradeKey] || 25.0;

    const districtMap = (req.district && DISTRICT_DISTANCES[req.district]) || DISTRICT_DISTANCES['Erode'] || {};
    const now = new Date();

    const recommendations: MarketRecommendation[] = state.markets.map((m, idx) => {
      const isLocal = req.district && m.district.toLowerCase() === req.district.toLowerCase();
      const localBonus = isLocal ? 3.0 : 0.0;
      const currentMarketPricePerKg = Math.round((basePrice + localBonus + (idx % 4) * 0.5) * 100) / 100;

      const distanceKm = isLocal ? 14.5 + (idx % 3) * 7.0 : (districtMap[m.id] || 45.0 + Math.abs(idx - 8) * 12);
      const travelMinutes = Math.round(distanceKm * 1.5);
      const transportCost = Math.round(distanceKm * 8 + 400);

      const grossValue = Math.round(req.quantityKg * currentMarketPricePerKg);
      const netRevenue = Math.max(0, grossValue - transportCost);
      const score = Math.min(98, Math.max(55, Math.round(92 - distanceKm * 0.08 + (isLocal ? 8 : 0))));

      const priceTrend: MarketTrendDay[] = [];
      for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
        const trendDate = new Date(now);
        trendDate.setDate(trendDate.getDate() - dayOffset);
        const dateLabel = dayOffset === 0 ? 'Today' : `Aug ${trendDate.getDate()}`;
        const dayPrice = Math.round((currentMarketPricePerKg - dayOffset * 0.4 + (dayOffset % 2) * 0.2) * 100) / 100;
        priceTrend.push({
          date: trendDate.toISOString().split('T')[0],
          dateLabel,
          pricePerKg: dayPrice,
        });
      }

      return {
        id: 9000 + m.id,
        marketId: m.id,
        marketName: m.name,
        district: m.district,
        cropName: req.cropName,
        varietyName: req.varietyName,
        qualityGrade: req.qualityGrade,
        currentMarketPricePerKg,
        distanceKm,
        estimatedTravelMinutes: travelMinutes,
        estimatedTransportCost: transportCost,
        grossValue,
        estimatedNetRevenue: netRevenue,
        recommendationScore: score,
        rankOrder: idx + 1,
        observedAt: now.toISOString(),
        generatedAt: now.toISOString(),
        priceTrend,
      };
    });

    const sortMode = req.sortMode || 'BEST_NET_REALIZATION';
    if (sortMode === 'BEST_NET_REALIZATION') {
      recommendations.sort((a, b) => b.estimatedNetRevenue - a.estimatedNetRevenue);
    } else if (sortMode === 'NEAREST') {
      recommendations.sort((a, b) => a.distanceKm - b.distanceKm);
    } else if (sortMode === 'HIGHEST_PRICE') {
      recommendations.sort((a, b) => b.currentMarketPricePerKg - a.currentMarketPricePerKg);
    }

    recommendations.forEach((r, idx) => {
      r.rankOrder = idx + 1;
    });

    return recommendations;
  },

  async getMarketPriceTrend(
    cropName: string,
    varietyName: string,
    qualityGrade: string
  ): Promise<MarketTrendDay[]> {
    const key = `${cropName}-${varietyName}`;
    const gradeKey = qualityGrade.toUpperCase().includes('A')
      ? 'GRADE_A'
      : qualityGrade.toUpperCase().includes('B')
      ? 'GRADE_B'
      : 'GRADE_C';
    const priceMap = VARIETY_GRADE_PRICES[key] || { GRADE_A: 28.0, GRADE_B: 23.0, GRADE_C: 18.0 };
    const basePrice = priceMap[gradeKey] || 25.0;

    const now = new Date();
    const trend: MarketTrendDay[] = [];
    for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
      const d = new Date(now);
      d.setDate(d.getDate() - dayOffset);
      const dateLabel = dayOffset === 0 ? 'Today' : `Aug ${d.getDate()}`;
      const dayPrice = Math.round((basePrice - dayOffset * 0.35 + (dayOffset % 2) * 0.25) * 100) / 100;
      trend.push({
        date: d.toISOString().split('T')[0],
        dateLabel,
        pricePerKg: dayPrice,
      });
    }
    return trend;
  },
};
