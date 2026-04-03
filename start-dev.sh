#!/bin/bash
export PATH="/opt/homebrew/bin:$PATH"
cd /Users/shubhambhandari/Desktop/forecast-engine
exec node node_modules/next/dist/bin/next dev --port 3000
