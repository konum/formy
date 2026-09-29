#!/bin/bash

rm -rf dist/formy
npx ng build formy --configuration production
cd dist/formy
npm login
npm publish