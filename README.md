# MediLedger - Decentralized Healthcare Record Management System

A blockchain-based medical record management system built with React.js, FastAPI, MongoDB, Ethereum (Sepolia), and IPFS.

## Features

- **Secure Medical Records**: Upload encrypted medical files to IPFS
- **Blockchain Integration**: Store file hashes and permissions on Ethereum
- **Access Control**: Patients control doctor access via smart contracts
- **MetaMask Integration**: Web3 wallet authentication
- **Role-Based Access**: Patient, Doctor, and Admin roles

## Tech Stack

### Frontend
- React.js
- Ethers.js (v5.7.2)
- IPFS HTTP Client
- Tailwind CSS
- Shadcn UI Components

### Backend
- FastAPI (Python)
- MongoDB (metadata storage)
- Web3.py (blockchain interaction)
- IPFS (decentralized storage)
- JWT Authentication
- Cryptography (AES encryption)

### Blockchain
- Ethereum Sepolia Testnet
- Solidity Smart Contract
- MetaMask Wallet

## Prerequisites

Before running the application, ensure you have:

1. **Node.js** (v16 or higher) and **Yarn**
2. **Python** (v3.11 or higher)
3. **MongoDB** (running locally on port 27017)
4. **IPFS Node** (running locally on port 5001)
5. **MetaMask** browser extension installed
6. **Sepolia Test ETH** in your MetaMask wallet

### Setting up IPFS

```bash
# Install IPFS
# macOS
brew install ipfs

# Linux
wget https://dist.ipfs.io/go-ipfs/v0.17.0/go-ipfs_v0.17.0_linux-amd64.tar.gz
tar -xvzf go-ipfs_v0.17.0_linux-amd64.tar.gz
cd go-ipfs
sudo bash install.sh

# Initialize and start IPFS daemon
ipfs init
ipfs daemon
```

### Setting up MongoDB

```bash
# macOS
brew install mongodb-community
brew services start mongodb-community

# Linux
sudo apt-get install mongodb
sudo systemctl start mongodb
```

## Installation & Setup

### 1. Clone the Repository

```bash
cd /app
```

### 2. Backend Setup

```bash
cd backend

# Install Python dependencies
pip install -r requirements.txt

# Environment variables are already configured in backend/.env
# Verify MONGO_URL, SEPOLIA_RPC_URL, and other settings
```

### 3. Frontend Setup

```bash
cd frontend

# Install Node dependencies
yarn install

# Environment variables are already configured in frontend/.env
```

### 4. Deploy Smart Contract

You need to deploy the MediLedger smart contract to Sepolia testnet:

#### Option A: Using Remix IDE (Recommended)

1. Go to [Remix IDE](https://remix.ethereum.org)
2. Create a new file `MediLedger.sol`
3. Copy the contract code from `/app/contracts/MediLedger.sol`
4. Compile the contract (Solidity 0.8.0+)
5. Deploy using:
   - Environment: "Injected Provider - MetaMask"
   - Network: Sepolia
   - Make sure you have test ETH in your wallet
6. Copy the deployed contract address
7. Update the contract address in:
   - `/app/frontend/.env` → `REACT_APP_CONTRACT_ADDRESS="<address>"`
   - `/app/backend/.env` → `CONTRACT_ADDRESS="<address>"`

#### Option B: Using Hardhat (Advanced)

```bash
# Install Hardhat
npm install --save-dev hardhat @nomiclabs/hardhat-ethers ethers

# Deploy (requires configuration)
npx hardhat run scripts/deploy.js --network sepolia
```

### 5. Get Test ETH (Sepolia)

Get free test ETH from Sepolia faucets:
- [Alchemy Sepolia Faucet](https://sepoliafaucet.com/)
- [Infura Sepolia Faucet](https://www.infura.io/faucet/sepolia)

## Running the Application

### 1. Start MongoDB (if not running)

```bash
# Check if MongoDB is running
sudo systemctl status mongodb
# or
brew services list | grep mongodb
```

### 2. Start IPFS Daemon

```bash
# In a new terminal
ipfs daemon
```

### 3. Start Backend Server

```bash
cd /app/backend
# Backend runs automatically via supervisor on port 8001
# Check status:
sudo supervisorctl status backend

# If needed, restart:
sudo supervisorctl restart backend

# View logs:
tail -f /var/log/supervisor/backend.*.log
```

### 4. Start Frontend Server

```bash
cd /app/frontend
# Frontend runs automatically via supervisor on port 3000
# Check status:
sudo supervisorctl status frontend

# If needed, restart:
sudo supervisorctl restart frontend
```

### 5. Access the Application

Open your browser and navigate to:
```
https://securemedchain-1.preview.emergentagent.com
```

Or locally:
```
http://localhost:3000
```

## User Guide

### For Patients

1. **Register** an account with role "Patient"
2. **Login** with your credentials
3. **Connect MetaMask** wallet
4. **Upload Medical Record**:
   - Click "Upload New Record"
   - Fill in title, description, and select file
   - Confirm MetaMask transaction
   - Wait for IPFS upload and blockchain confirmation
5. **Manage Access**:
   - View incoming access requests from doctors
   - Grant or revoke access via blockchain transactions

### For Doctors

1. **Register** an account with role "Doctor"
2. **Login** with your credentials
3. **Connect MetaMask** wallet
4. **Request Access**:
   - Click "Search Patients"
   - Enter patient email
   - Send access request
5. **View Records**:
   - Once approved, view patient records
   - Access records securely through IPFS

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/user/me` - Get current user info

### Medical Records
- `POST /api/records/upload` - Upload medical record
- `GET /api/records/list` - List accessible records
- `GET /api/records/{id}` - Get specific record
- `GET /api/records/{id}/download` - Download record from IPFS

### Access Management
- `POST /api/access/request` - Request patient access
- `GET /api/access/requests/incoming` - Get incoming requests (patient)
- `GET /api/access/requests/outgoing` - Get outgoing requests (doctor)
- `POST /api/access/grant/{id}` - Grant access
- `POST /api/access/revoke/{id}` - Revoke access

### Users
- `GET /api/users/search` - Search users by role/email

## Smart Contract Functions

```solidity
// Add medical record
function addRecord(string memory _ipfsHash)

// Grant doctor access
function grantAccess(address _doctor)

// Revoke doctor access
function revokeAccess(address _doctor)

// Get record details
function getRecord(address _patient, uint256 _recordId)

// Check access permission
function hasAccess(address _patient, address _doctor)

// Get patient's record count
function getRecordCount(address _patient)
```

## Project Structure

```
/app/
├── backend/
│   ├── server.py           # Main FastAPI application
│   ├── models.py           # Pydantic models
│   ├── auth.py             # Authentication logic
│   ├── encryption.py       # File encryption service
│   ├── ipfs_service.py     # IPFS integration
│   ├── requirements.txt    # Python dependencies
│   └── .env               # Environment variables
│
├── frontend/
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API & Web3 services
│   │   ├── App.js         # Main app component
│   │   └── index.js       # Entry point
│   ├── package.json       # Node dependencies
│   └── .env              # Environment variables
│
├── contracts/
│   └── MediLedger.sol     # Solidity smart contract
│
└── scripts/
    └── deploy.js          # Contract deployment script
```

## Troubleshooting

### Common Issues

1. **MetaMask not connecting**
   - Ensure MetaMask is installed
   - Switch to Sepolia network
   - Refresh the page

2. **IPFS upload failing**
   - Check if IPFS daemon is running: `ipfs id`
   - Restart daemon: `ipfs daemon`

3. **MongoDB connection error**
   - Verify MongoDB is running: `sudo systemctl status mongodb`
   - Check connection string in `.env`

4. **Transaction failing**
   - Ensure you have enough Sepolia ETH
   - Check gas limits
   - Verify contract is deployed

5. **Backend API errors**
   - Check backend logs: `tail -f /var/log/supervisor/backend.*.log`
   - Restart backend: `sudo supervisorctl restart backend`

## Security Notes

⚠️ **Important Security Considerations:**

- This is a demonstration application for testnet use only
- Never use real private keys or mainnet wallets
- Never upload actual medical records containing sensitive information
- The encryption key in `.env` should be properly secured in production
- Implement proper key management for production deployment
- Add rate limiting and additional security measures for production

## Environment Variables

### Backend (.env)
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=mediledger_db
JWT_SECRET_KEY=<your-secret-key>
ENCRYPTION_KEY=<auto-generated>
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/<your-key>
DEPLOYER_PRIVATE_KEY=<your-private-key>
CONTRACT_ADDRESS=<deployed-contract-address>
```

### Frontend (.env)
```
REACT_APP_BACKEND_URL=<backend-url>
REACT_APP_CONTRACT_ADDRESS=<deployed-contract-address>
REACT_APP_SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/<your-key>
```

## Testing

### Test User Accounts

After registration, you can create test accounts:

**Patient Account:**
- Email: patient@test.com
- Password: Test123!
- Role: Patient

**Doctor Account:**
- Email: doctor@test.com
- Password: Test123!
- Role: Doctor

### Testing Flow

1. Register a patient account
2. Register a doctor account
3. Login as patient and connect wallet
4. Upload a test file
5. Login as doctor and request access to patient
6. Login as patient and grant access
7. Login as doctor and view records

## License

MIT License

## Support

For issues and questions:
- Check the troubleshooting section
- Review backend logs
- Ensure all services (MongoDB, IPFS) are running
- Verify wallet has test ETH

## Acknowledgments

- Ethereum Foundation for Sepolia testnet
- IPFS for decentralized storage
- MetaMask for Web3 integration
- Alchemy for RPC services
