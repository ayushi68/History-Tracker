import axios, { AxiosResponse } from 'axios';
import { Parser } from "xml2js";

const xmlParser = new Parser({
  explicitArray: false,
  mergeAttrs: true,
  explicitRoot: false,
});


export interface JobFeedItem {
  title: string;
  description?: string;
  company?: string;
  location?: string;
  salary?: string;
  category?: string;
  jobType?: string;
  region?: string;
  url?: string;
  guid?: string;
  pubDate?: string;
  [key: string]: any;
}

export interface JobApiResponse {
  items: JobFeedItem[];
  sourceUrl: string;
}

export class JobApiService {
  private readonly timeout = 30000; // 30 seconds

  /**
   * Fetches jobs from a given API URL
   * Handles both XML and JSON responses
   */
  async fetchJobsFromApi(url: string): Promise<JobApiResponse> {
    try {
      console.log(`📡 Fetching jobs from: ${url}`);
      
      const response: AxiosResponse = await axios.get(url, {
        timeout: this.timeout,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; JobImporter/1.0)',
          'Accept': 'application/xml, application/json, text/xml, */*',
        },
      });

      const contentType = response.headers['content-type'] || '';
      let items: JobFeedItem[] = [];

      if (contentType.includes('xml') || url.includes('rss') || url.includes('feed')) {
        items = await this.parseXMLResponse(response.data, url);
      } else if (contentType.includes('json')) {
        items = this.parseJSONResponse(response.data);
      } else {
        // Try to parse as XML first, fallback to JSON
        try {
          items = await this.parseXMLResponse(response.data, url);
        } catch {
          items = this.parseJSONResponse(response.data);
        }
      }

      console.log(`✅ Fetched ${items.length} jobs from ${url}`);
      return { items, sourceUrl: url };
    } catch (error: any) {
      console.error(`❌ Error fetching jobs from ${url}:`, error.message);
      throw new Error(`Failed to fetch jobs from ${url}: ${error.message}`);
    }
  }

  /**
   * Parses XML response and converts it to JSON
   */
 private async parseXMLResponse(xmlData: string, sourceUrl: string): Promise<JobFeedItem[]> {
  try {
    const parsed = await xmlParser.parseStringPromise(xmlData);

    if (parsed.rss && parsed.rss.channel) {
      const channel = parsed.rss.channel;
      const items = Array.isArray(channel.item) ? channel.item : [channel.item].filter(Boolean);
      return items.map((item: any) => this.normalizeJobItem(item, sourceUrl));
    }

    if (parsed.feed && parsed.feed.entry) {
      const entries = Array.isArray(parsed.feed.entry) ? parsed.feed.entry : [parsed.feed.entry].filter(Boolean);
      return entries.map((entry: any) => this.normalizeJobItem(entry, sourceUrl));
    }

    if (parsed.item) {
      const items = Array.isArray(parsed.item) ? parsed.item : [parsed.item].filter(Boolean);
      return items.map((item: any) => this.normalizeJobItem(item, sourceUrl));
    }

    return [];
  } catch (error: any) {
    console.error('Error parsing XML:', error.message);
    throw new Error(`XML parsing failed: ${error.message}`);
  }
}


  /**
   * Parses JSON response
   */
  private parseJSONResponse(jsonData: any): JobFeedItem[] {
    if (Array.isArray(jsonData)) {
      return jsonData;
    }
    if (jsonData.items && Array.isArray(jsonData.items)) {
      return jsonData.items;
    }
    if (jsonData.jobs && Array.isArray(jsonData.jobs)) {
      return jsonData.jobs;
    }
    return [];
  }

  /**
   * Normalizes job item from different feed formats
   */
  private normalizeJobItem(item: any, sourceUrl: string): JobFeedItem {
    // Extract category and job type from URL if present
    const urlParams = new URLSearchParams(sourceUrl.split('?')[1] || '');
    const category = urlParams.get('job_categories') || item.category || item['job:category'] || '';
    const jobType = urlParams.get('job_types') || item['job:type'] || item.type || '';
    const region = urlParams.get('search_region') || item.region || '';

    return {
      title: item.title?._ || item.title || item['dc:title'] || 'Untitled Job',
      description: item.description?._ || item.description || item.summary?._ || item.summary || item.content?._ || item.content || '',
      company: item.company || item['job:company'] || item['dc:creator'] || '',
      location: item.location || item['job:location'] || '',
      salary: item.salary || item['job:salary'] || '',
      category: category,
      jobType: jobType,
      region: region,
      url: item.link?._ || item.link || item.guid?._ || item.guid || item.id || '',
      guid: item.guid?._ || item.guid || item.id || item.link?._ || item.link || '',
      pubDate: item.pubDate || item.published || item['dc:date'] || item.updated || '',
    };
  }

  /**
   * Fetches jobs from multiple API sources
   */
  async fetchJobsFromMultipleSources(urls: string[]): Promise<JobApiResponse[]> {
    const promises = urls.map(url => 
      this.fetchJobsFromApi(url).catch(error => {
        console.error(`Failed to fetch from ${url}:`, error.message);
        return { items: [], sourceUrl: url };
      })
    );

    return Promise.all(promises);
  }
}

export const jobApiService = new JobApiService();

