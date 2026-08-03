/**
 * Seed / mock data for offline development and testing.
 * When NASA API is unavailable (no key, no network),
 * the NasaApiService can fall back to this data.
 *
 * Usage in NasaApiService.fetchAll():
 *   import { SEED_FLARES, SEED_CMES, SEED_STORMS } from './nasa-seed.data';
 *   this.solarFlares.set(SEED_FLARES);
 */

import { SolarFlare, CME, GeomagneticStorm } from '../models/nasa.models';

export const SEED_FLARES: SolarFlare[] = [
  {
    flrID: 'FL-2024-001',
    instruments: [{ displayName: 'GOES-P 1.0-8.0' }],
    beginTime: '2024-10-01T08:14:00Z',
    peakTime:  '2024-10-01T08:27:00Z',
    endTime:   '2024-10-01T08:55:00Z',
    classType: 'X4.5',
    sourceLocation: 'S12W33',
    activeRegionNum: 13842,
    linkedEvents: null,
    link: 'https://webtools.ccmc.gsfc.nasa.gov/DONKI/view/FLR/28001',
  },
  {
    flrID: 'FL-2024-002',
    instruments: [{ displayName: 'GOES-P 1.0-8.0' }],
    beginTime: '2024-10-03T12:00:00Z',
    peakTime:  '2024-10-03T12:18:00Z',
    endTime:   '2024-10-03T12:45:00Z',
    classType: 'M8.2',
    sourceLocation: 'N14E12',
    activeRegionNum: 13855,
    linkedEvents: [{ activityID: 'CME-2024-001' }],
    link: 'https://webtools.ccmc.gsfc.nasa.gov/DONKI/view/FLR/28050',
  },
  {
    flrID: 'FL-2024-003',
    instruments: [{ displayName: 'GOES-P 1.0-8.0' }],
    beginTime: '2024-10-06T05:30:00Z',
    peakTime:  '2024-10-06T05:42:00Z',
    endTime:   '2024-10-06T06:10:00Z',
    classType: 'C6.7',
    sourceLocation: 'S08W55',
    activeRegionNum: 13823,
    linkedEvents: null,
    link: 'https://webtools.ccmc.gsfc.nasa.gov/DONKI/view/FLR/28090',
  },
  {
    flrID: 'FL-2024-004',
    instruments: [{ displayName: 'GOES-P 1.0-8.0' }],
    beginTime: '2024-10-09T20:00:00Z',
    peakTime:  '2024-10-09T20:08:00Z',
    endTime:   '2024-10-09T20:33:00Z',
    classType: 'X2.1',
    sourceLocation: 'N11W25',
    activeRegionNum: 13871,
    linkedEvents: [{ activityID: 'CME-2024-002' }],
    link: 'https://webtools.ccmc.gsfc.nasa.gov/DONKI/view/FLR/28200',
  },
];

export const SEED_CMES: CME[] = [
  {
    activityID: 'CME-2024-001',
    catalog: 'M2M_CATALOG',
    startTime: '2024-10-03T12:48:00Z',
    sourceLocation: 'N14E12',
    activeRegionNum: 13855,
    link: 'https://webtools.ccmc.gsfc.nasa.gov/DONKI/view/CME/28051',
    note: 'Full halo CME associated with M8.2 flare. Earthbound trajectory confirmed.',
    instruments: [{ displayName: 'SOHO: LASCO/C2' }],
    cmeAnalyses: [
      {
        time21_5: '2024-10-03T19:00:00Z',
        latitude: 14,
        longitude: 12,
        halfAngle: 55,
        speed: 1872,
        type: 'C',
        isMostAccurate: true,
        note: 'Fast full-halo event',
        levelOfData: 1,
        link: 'https://webtools.ccmc.gsfc.nasa.gov/DONKI/view/CMEAnalysis/28052',
        enlilList: [
          {
            au: 1,
            modelCompletionTime: '2024-10-03T22:00:00Z',
            estimatedShockArrivalTime: '2024-10-05T18:00:00Z',
            estimatedDuration: 18,
            rmin_re: null, kp_18: 7, kp_90: 8, kp_135: 8, kp_180: 7,
            isEarthGB: true,
            link: 'https://webtools.ccmc.gsfc.nasa.gov/DONKI/view/WSA-ENLIL/28053',
            impactList: [
              {
                isGlancingBlow: false,
                location: 'Earth',
                arrivalTime: '2024-10-05T18:30:00Z',
              },
            ],
          },
        ],
      },
    ],
    linkedEvents: [{ activityID: 'FL-2024-002' }],
  },
  {
    activityID: 'CME-2024-002',
    catalog: 'M2M_CATALOG',
    startTime: '2024-10-09T20:36:00Z',
    sourceLocation: 'N11W25',
    activeRegionNum: 13871,
    link: 'https://webtools.ccmc.gsfc.nasa.gov/DONKI/view/CME/28205',
    note: 'X2.1 associated CME with high speed. Glancing blow expected.',
    instruments: [{ displayName: 'SOHO: LASCO/C2' }],
    cmeAnalyses: [
      {
        time21_5: '2024-10-10T03:00:00Z',
        latitude: 11,
        longitude: -25,
        halfAngle: 40,
        speed: 2340,
        type: 'C',
        isMostAccurate: true,
        note: 'Very fast CME, possible extreme storm',
        levelOfData: 1,
        link: 'https://webtools.ccmc.gsfc.nasa.gov/DONKI/view/CMEAnalysis/28206',
        enlilList: [
          {
            au: 1,
            modelCompletionTime: '2024-10-10T06:00:00Z',
            estimatedShockArrivalTime: '2024-10-11T12:00:00Z',
            estimatedDuration: 24,
            rmin_re: null, kp_18: 8, kp_90: 9, kp_135: 9, kp_180: 8,
            isEarthGB: true,
            link: 'https://webtools.ccmc.gsfc.nasa.gov/DONKI/view/WSA-ENLIL/28207',
            impactList: [
              {
                isGlancingBlow: true,
                location: 'Earth',
                arrivalTime: '2024-10-11T14:00:00Z',
              },
            ],
          },
        ],
      },
    ],
    linkedEvents: [{ activityID: 'FL-2024-004' }],
  },
];

export const SEED_STORMS: GeomagneticStorm[] = [
  {
    gstID: 'GST-2024-001',
    startTime: '2024-10-05T20:00:00Z',
    allKpIndex: [
      { observedTime: '2024-10-05T20:00:00Z', kpIndex: 5, source: 'NOAA' },
      { observedTime: '2024-10-05T23:00:00Z', kpIndex: 7, source: 'NOAA' },
      { observedTime: '2024-10-06T02:00:00Z', kpIndex: 8, source: 'NOAA' },
      { observedTime: '2024-10-06T05:00:00Z', kpIndex: 9, source: 'NOAA' },
      { observedTime: '2024-10-06T08:00:00Z', kpIndex: 8, source: 'NOAA' },
      { observedTime: '2024-10-06T11:00:00Z', kpIndex: 7, source: 'NOAA' },
      { observedTime: '2024-10-06T14:00:00Z', kpIndex: 6, source: 'NOAA' },
      { observedTime: '2024-10-06T17:00:00Z', kpIndex: 5, source: 'NOAA' },
      { observedTime: '2024-10-06T20:00:00Z', kpIndex: 4, source: 'NOAA' },
    ],
    linkedEvents: [{ activityID: 'CME-2024-001' }],
    link: 'https://webtools.ccmc.gsfc.nasa.gov/DONKI/view/GST/28150',
  },
  {
    gstID: 'GST-2024-002',
    startTime: '2024-10-11T14:00:00Z',
    allKpIndex: [
      { observedTime: '2024-10-11T14:00:00Z', kpIndex: 6, source: 'NOAA' },
      { observedTime: '2024-10-11T17:00:00Z', kpIndex: 8, source: 'NOAA' },
      { observedTime: '2024-10-11T20:00:00Z', kpIndex: 9, source: 'NOAA' },
      { observedTime: '2024-10-11T23:00:00Z', kpIndex: 9, source: 'NOAA' },
      { observedTime: '2024-10-12T02:00:00Z', kpIndex: 8, source: 'NOAA' },
      { observedTime: '2024-10-12T05:00:00Z', kpIndex: 7, source: 'NOAA' },
    ],
    linkedEvents: [{ activityID: 'CME-2024-002' }],
    link: 'https://webtools.ccmc.gsfc.nasa.gov/DONKI/view/GST/28250',
  },
];
