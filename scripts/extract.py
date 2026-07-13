import json
import os

transcript_path = r'C:\Users\balab\.gemini\antigravity-ide\brain\f587b432-c627-46e9-bf94-a01705068ae7\.system_generated\logs\transcript_full.jsonl'
output_dir = r'c:\mzkp'

def extract_files():
    with open(transcript_path, 'r', encoding='utf-8') as f:
        for line in f:
            try:
                data = json.loads(line)
                if data.get('type') == 'USER_INPUT' and '1. The Cryptographic Core' in data.get('content', ''):
                    content = data['content']
                    
                    # File 1: core/zk_engine.py
                    start1 = content.find('```python\nimport hashlib')
                    if start1 == -1: start1 = content.find('```python\r\nimport hashlib')
                    end1 = content.find('```', start1 + 10)
                    zk_engine_code = content[start1 + 9:end1].strip()
                    
                    os.makedirs(os.path.join(output_dir, 'core'), exist_ok=True)
                    with open(os.path.join(output_dir, 'core', 'zk_engine.py'), 'w', encoding='utf-8') as out:
                        out.write(zk_engine_code)
                        
                    # File 2: core/benchmarks.py
                    start2 = content.find('```python\nimport time')
                    if start2 == -1: start2 = content.find('```python\r\nimport time')
                    end2 = content.find('```', start2 + 10)
                    benchmarks_code = content[start2 + 9:end2].strip()
                    
                    with open(os.path.join(output_dir, 'core', 'benchmarks.py'), 'w', encoding='utf-8') as out:
                        out.write(benchmarks_code)
                        
                    # File 3: core/tests/test_crypto.py
                    start3 = content.find('```python\nimport pytest')
                    if start3 == -1: start3 = content.find('```python\r\nimport pytest')
                    end3 = content.find('```', start3 + 10)
                    test_crypto_code = content[start3 + 9:end3].strip()
                    
                    os.makedirs(os.path.join(output_dir, 'core', 'tests'), exist_ok=True)
                    with open(os.path.join(output_dir, 'core', 'tests', '__init__.py'), 'w', encoding='utf-8') as out:
                        pass
                    with open(os.path.join(output_dir, 'core', 'tests', 'test_crypto.py'), 'w', encoding='utf-8') as out:
                        out.write(test_crypto_code)
                        
                    # File 4: scripts/reproduce.sh
                    start4 = content.find('```bash\n#!/usr/bin/env bash')
                    if start4 == -1: start4 = content.find('```bash\r\n#!/usr/bin/env bash')
                    end4 = content.find('```', start4 + 10)
                    reproduce_code = content[start4 + 7:end4].strip()
                    
                    os.makedirs(os.path.join(output_dir, 'scripts'), exist_ok=True)
                    with open(os.path.join(output_dir, 'scripts', 'reproduce.sh'), 'w', encoding='utf-8', newline='\n') as out:
                        out.write(reproduce_code)
                    
                    print("Successfully extracted files.")
                    break
            except Exception as e:
                pass

if __name__ == '__main__':
    extract_files()
