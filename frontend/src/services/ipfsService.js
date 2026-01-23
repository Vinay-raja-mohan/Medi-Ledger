import { create } from 'ipfs-http-client';

class IPFSService {
  constructor() {
    try {
      // Connect to local IPFS node
      this.client = create({ host: '127.0.0.1', port: 5001, protocol: 'http' });
    } catch (error) {
      console.error('IPFS connection error:', error);
      this.client = null;
    }
  }

  async uploadFile(file) {
    if (!this.client) {
      throw new Error('IPFS client not initialized');
    }

    try {
      const added = await this.client.add(file);
      return added.path; // This is the IPFS hash
    } catch (error) {
      console.error('IPFS upload error:', error);
      throw new Error('Failed to upload to IPFS');
    }
  }

  async downloadFile(hash) {
    if (!this.client) {
      throw new Error('IPFS client not initialized');
    }

    try {
      const chunks = [];
      for await (const chunk of this.client.cat(hash)) {
        chunks.push(chunk);
      }
      return new Blob(chunks);
    } catch (error) {
      console.error('IPFS download error:', error);
      throw new Error('Failed to download from IPFS');
    }
  }

  getGatewayUrl(hash) {
    return `https://ipfs.io/ipfs/${hash}`;
  }
}

export default new IPFSService();
