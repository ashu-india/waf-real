import { type GeoLocation, type Site } from "@shared/schema";

export interface GeoBlockingResult {
  isBlocked: boolean;
  reason?: string;
  location: GeoLocation;
}

export class GeolocationService {
  private static instance: GeolocationService;
  private geoCache = new Map<string, GeoLocation>();
  private cacheTtl = 60 * 60 * 1000; // 1 hour

  private constructor() {}

  static getInstance(): GeolocationService {
    if (!GeolocationService.instance) {
      GeolocationService.instance = new GeolocationService();
    }
    return GeolocationService.instance;
  }

  async getGeoLocation(ip: string): Promise<GeoLocation> {
    // Check cache first
    const cached = this.geoCache.get(ip);
    if (cached) {
      return cached;
    }

    // In a real implementation, this would call a geolocation API (MaxMind, IPstack, etc.)
    // For demonstration, we'll simulate geolocation data
    const geoData = await this.simulateGeoLookup(ip);
    
    // Cache the result
    this.geoCache.set(ip, geoData);
    
    // Clean up cache periodically
    setTimeout(() => {
      this.geoCache.delete(ip);
    }, this.cacheTtl);

    return geoData;
  }

  async checkGeoblocking(ip: string, site: Site): Promise<GeoBlockingResult> {
    if (!site.geoBlocking.enabled) {
      const location = await this.getGeoLocation(ip);
      return {
        isBlocked: false,
        location,
      };
    }

    const location = await this.getGeoLocation(ip);
    const { geoBlocking } = site;

    let isBlocked = false;
    let reason = '';

    if (geoBlocking.mode === 'block') {
      // Block mode: block countries in the blockedCountries list
      if (geoBlocking.blockedCountries.includes(location.countryCode)) {
        isBlocked = true;
        reason = `Traffic from ${location.country} (${location.countryCode}) is blocked`;
      }
    } else if (geoBlocking.mode === 'allow') {
      // Allow mode: only allow countries in the allowedCountries list
      if (!geoBlocking.allowedCountries.includes(location.countryCode)) {
        isBlocked = true;
        reason = `Traffic from ${location.country} (${location.countryCode}) is not in the allowed countries list`;
      }
    }

    return {
      isBlocked,
      reason: isBlocked ? reason : undefined,
      location,
    };
  }

  private async simulateGeoLookup(ip: string): Promise<GeoLocation> {
    // Simulate different geographic locations based on IP patterns
    // In a real implementation, this would use a proper geolocation database/service
    
    if (ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.')) {
      // Private IP ranges - simulate local network
      return {
        country: 'United States',
        countryCode: 'US',
        region: 'Local Network',
        city: 'Local',
        lat: 39.0458,
        lng: -76.6413,
        timezone: 'America/New_York',
      };
    }

    // Simulate various countries based on IP ranges (simplified)
    const ipNum = this.ipToNumber(ip);
    const countryIndex = ipNum % this.simulatedCountries.length;
    const countryData = this.simulatedCountries[countryIndex];

    return {
      country: countryData.name,
      countryCode: countryData.code,
      region: countryData.regions[ipNum % countryData.regions.length],
      city: countryData.cities[ipNum % countryData.cities.length],
      lat: countryData.lat + (Math.random() - 0.5) * 10, // Add some variation
      lng: countryData.lng + (Math.random() - 0.5) * 10,
      timezone: countryData.timezone,
    };
  }

  private ipToNumber(ip: string): number {
    return ip.split('.').reduce((acc, octet, index) => {
      return acc + parseInt(octet, 10) * Math.pow(256, 3 - index);
    }, 0);
  }

  private simulatedCountries = [
    {
      name: 'United States',
      code: 'US',
      regions: ['California', 'New York', 'Texas', 'Florida'],
      cities: ['Los Angeles', 'New York', 'Chicago', 'Houston'],
      lat: 39.8283,
      lng: -98.5795,
      timezone: 'America/New_York',
    },
    {
      name: 'China',
      code: 'CN',
      regions: ['Beijing', 'Shanghai', 'Guangdong', 'Sichuan'],
      cities: ['Beijing', 'Shanghai', 'Shenzhen', 'Chengdu'],
      lat: 35.8617,
      lng: 104.1954,
      timezone: 'Asia/Shanghai',
    },
    {
      name: 'Russia',
      code: 'RU',
      regions: ['Moscow Oblast', 'Saint Petersburg', 'Novosibirsk Oblast'],
      cities: ['Moscow', 'Saint Petersburg', 'Novosibirsk', 'Yekaterinburg'],
      lat: 61.5240,
      lng: 105.3188,
      timezone: 'Europe/Moscow',
    },
    {
      name: 'Germany',
      code: 'DE',
      regions: ['Bavaria', 'North Rhine-Westphalia', 'Baden-Württemberg'],
      cities: ['Berlin', 'Munich', 'Frankfurt', 'Hamburg'],
      lat: 51.1657,
      lng: 10.4515,
      timezone: 'Europe/Berlin',
    },
    {
      name: 'United Kingdom',
      code: 'GB',
      regions: ['England', 'Scotland', 'Wales'],
      cities: ['London', 'Birmingham', 'Manchester', 'Edinburgh'],
      lat: 55.3781,
      lng: -3.4360,
      timezone: 'Europe/London',
    },
    {
      name: 'France',
      code: 'FR',
      regions: ['Île-de-France', 'Provence-Alpes-Côte d\'Azur', 'Auvergne-Rhône-Alpes'],
      cities: ['Paris', 'Marseille', 'Lyon', 'Toulouse'],
      lat: 46.2276,
      lng: 2.2137,
      timezone: 'Europe/Paris',
    },
    {
      name: 'Brazil',
      code: 'BR',
      regions: ['São Paulo', 'Rio de Janeiro', 'Minas Gerais'],
      cities: ['São Paulo', 'Rio de Janeiro', 'Salvador', 'Brasília'],
      lat: -14.2350,
      lng: -51.9253,
      timezone: 'America/Sao_Paulo',
    },
    {
      name: 'India',
      code: 'IN',
      regions: ['Maharashtra', 'Delhi', 'Karnataka', 'Tamil Nadu'],
      cities: ['Mumbai', 'Delhi', 'Bangalore', 'Chennai'],
      lat: 20.5937,
      lng: 78.9629,
      timezone: 'Asia/Kolkata',
    },
    {
      name: 'Japan',
      code: 'JP',
      regions: ['Tokyo', 'Osaka', 'Kanagawa', 'Aichi'],
      cities: ['Tokyo', 'Osaka', 'Yokohama', 'Nagoya'],
      lat: 36.2048,
      lng: 138.2529,
      timezone: 'Asia/Tokyo',
    },
    {
      name: 'Canada',
      code: 'CA',
      regions: ['Ontario', 'Quebec', 'British Columbia', 'Alberta'],
      cities: ['Toronto', 'Montreal', 'Vancouver', 'Calgary'],
      lat: 56.1304,
      lng: -106.3468,
      timezone: 'America/Toronto',
    },
  ];

  getCountryList(): Array<{code: string, name: string}> {
    return this.simulatedCountries.map(country => ({
      code: country.code,
      name: country.name,
    }));
  }

  async getThreatScore(location: GeoLocation): Promise<number> {
    // Simulate threat scoring based on geographic location
    // In a real implementation, this would use threat intelligence data
    
    const highRiskCountries = ['CN', 'RU', 'KP', 'IR', 'SY'];
    const mediumRiskCountries = ['PK', 'BD', 'NG', 'EG'];
    const lowRiskCountries = ['US', 'GB', 'DE', 'FR', 'CA', 'AU', 'JP', 'NL', 'SE', 'NO'];

    if (highRiskCountries.includes(location.countryCode)) {
      return 0.8 + Math.random() * 0.2;
    } else if (mediumRiskCountries.includes(location.countryCode)) {
      return 0.4 + Math.random() * 0.3;
    } else if (lowRiskCountries.includes(location.countryCode)) {
      return 0.0 + Math.random() * 0.2;
    } else {
      return 0.3 + Math.random() * 0.4;
    }
  }
}

export const geolocationService = GeolocationService.getInstance();