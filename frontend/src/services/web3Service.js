import { ethers } from 'ethers';

const CONTRACT_ABI = [
  {
    "anonymous": false,
    "inputs": [
      {"indexed": true, "internalType": "address", "name": "patient", "type": "address"},
      {"indexed": true, "internalType": "address", "name": "doctor", "type": "address"},
      {"indexed": false, "internalType": "uint256", "name": "timestamp", "type": "uint256"}
    ],
    "name": "AccessGranted",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {"indexed": true, "internalType": "address", "name": "patient", "type": "address"},
      {"indexed": true, "internalType": "address", "name": "doctor", "type": "address"},
      {"indexed": false, "internalType": "uint256", "name": "timestamp", "type": "uint256"}
    ],
    "name": "AccessRevoked",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {"indexed": true, "internalType": "address", "name": "patient", "type": "address"},
      {"indexed": true, "internalType": "uint256", "name": "recordId", "type": "uint256"},
      {"indexed": false, "internalType": "string", "name": "ipfsHash", "type": "string"},
      {"indexed": false, "internalType": "uint256", "name": "timestamp", "type": "uint256"}
    ],
    "name": "RecordAdded",
    "type": "event"
  },
  {
    "inputs": [{"internalType": "string", "name": "_ipfsHash", "type": "string"}],
    "name": "addRecord",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "address", "name": "_doctor", "type": "address"}],
    "name": "grantAccess",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "address", "name": "_doctor", "type": "address"}],
    "name": "revokeAccess",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {"internalType": "address", "name": "_patient", "type": "address"},
      {"internalType": "uint256", "name": "_recordId", "type": "uint256"}
    ],
    "name": "getRecord",
    "outputs": [{"internalType": "string", "name": "", "type": "string"}, {"internalType": "uint256", "name": "", "type": "uint256"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {"internalType": "address", "name": "_patient", "type": "address"},
      {"internalType": "address", "name": "_doctor", "type": "address"}
    ],
    "name": "hasAccess",
    "outputs": [{"internalType": "bool", "name": "", "type": "bool"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "address", "name": "_patient", "type": "address"}],
    "name": "getRecordCount",
    "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
    "stateMutability": "view",
    "type": "function"
  }
];

class Web3Service {
  constructor() {
    this.provider = null;
    this.signer = null;
    this.contract = null;
    this.account = null;
  }

  async connectWallet() {
    if (typeof window.ethereum === 'undefined') {
      throw new Error('MetaMask is not installed');
    }

    try {
      // Request account access
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      this.account = accounts[0];

      // Create provider and signer
      this.provider = new ethers.providers.Web3Provider(window.ethereum);
      this.signer = this.provider.getSigner();

      // Check network
      const network = await this.provider.getNetwork();
      if (network.chainId !== 11155111) { // Sepolia chainId
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: '0xaa36a7' }], // Sepolia
          });
        } catch (switchError) {
          if (switchError.code === 4902) {
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [
                {
                  chainId: '0xaa36a7',
                  chainName: 'Sepolia Testnet',
                  nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
                  rpcUrls: [process.env.REACT_APP_SEPOLIA_RPC_URL],
                  blockExplorerUrls: ['https://sepolia.etherscan.io/'],
                },
              ],
            });
          } else {
            throw switchError;
          }
        }
      }

      // Initialize contract if address is set
      const contractAddress = process.env.REACT_APP_CONTRACT_ADDRESS;
      if (contractAddress && contractAddress !== '') {
        this.contract = new ethers.Contract(contractAddress, CONTRACT_ABI, this.signer);
      }

      // Listen for account changes
      window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length > 0) {
          this.account = accounts[0];
        } else {
          this.disconnect();
        }
      });

      return this.account;
    } catch (error) {
      console.error('Error connecting wallet:', error);
      throw error;
    }
  }

  disconnect() {
    this.provider = null;
    this.signer = null;
    this.contract = null;
    this.account = null;
  }

  async addRecord(ipfsHash) {
    if (!this.contract) {
      throw new Error('Contract not initialized');
    }

    const tx = await this.contract.addRecord(ipfsHash);
    await tx.wait();
    return tx.hash;
  }

  async grantAccess(doctorAddress) {
    if (!this.contract) {
      throw new Error('Contract not initialized');
    }

    const tx = await this.contract.grantAccess(doctorAddress);
    await tx.wait();
    return tx.hash;
  }

  async revokeAccess(doctorAddress) {
    if (!this.contract) {
      throw new Error('Contract not initialized');
    }

    const tx = await this.contract.revokeAccess(doctorAddress);
    await tx.wait();
    return tx.hash;
  }

  async getRecordCount(patientAddress) {
    if (!this.contract) {
      throw new Error('Contract not initialized');
    }

    const count = await this.contract.getRecordCount(patientAddress);
    return count.toNumber();
  }

  async hasAccess(patientAddress, doctorAddress) {
    if (!this.contract) {
      throw new Error('Contract not initialized');
    }

    return await this.contract.hasAccess(patientAddress, doctorAddress);
  }

  getAccount() {
    return this.account;
  }

  isConnected() {
    return this.account !== null;
  }
}

export default new Web3Service();
