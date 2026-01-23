import ipfshttpclient
import os
from typing import Union
import logging

logger = logging.getLogger(__name__)

class IPFSService:
    def __init__(self):
        try:
            # Connect to local IPFS node
            self.client = ipfshttpclient.connect('/ip4/127.0.0.1/tcp/5001')
            logger.info("Connected to IPFS node")
        except Exception as e:
            logger.warning(f"Failed to connect to IPFS: {e}")
            self.client = None
    
    def upload_file(self, file_data: bytes, filename: str = None) -> str:
        """Upload file to IPFS and return hash"""
        if not self.client:
            raise Exception("IPFS client not connected")
        
        try:
            result = self.client.add_bytes(file_data)
            ipfs_hash = result
            logger.info(f"File uploaded to IPFS: {ipfs_hash}")
            return ipfs_hash
        except Exception as e:
            logger.error(f"IPFS upload error: {e}")
            raise Exception(f"Failed to upload to IPFS: {str(e)}")
    
    def download_file(self, ipfs_hash: str) -> bytes:
        """Download file from IPFS using hash"""
        if not self.client:
            raise Exception("IPFS client not connected")
        
        try:
            file_data = self.client.cat(ipfs_hash)
            return file_data
        except Exception as e:
            logger.error(f"IPFS download error: {e}")
            raise Exception(f"Failed to download from IPFS: {str(e)}")

ipfs_service = IPFSService()