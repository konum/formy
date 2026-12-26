#!/bin/bash

rm -rf dist/formy
npx ng build formy --configuration production
cd dist/formy
cp ./.npmrc dist/formy/.npmrc
npm login
npm publish