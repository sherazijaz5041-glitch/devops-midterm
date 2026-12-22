pipeline {
    agent any

    environment {
        IMAGE_REPO = 'sheraz112/devops-portal'
        HOST_PORT  = '3001'
        DOCKER_CRED_ID = 'dockerhub-creds'
        PATH = "C:\\Users\\PAK\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin;${env.PATH}"
        DOCKER_CONFIG = 'C:\\Users\\PAK\\.docker'
    }

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    stages {
        stage('Check Docker Environment') {
            steps {
                script {
                    // Determine image tag from Git commit SHA (fallback to BUILD_NUMBER)
                    def shortSha = ''
                    if (isUnix()) {
                        shortSha = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim()
                    } else {
                        shortSha = bat(script: '@git rev-parse --short HEAD', returnStdout: true).trim()
                    }
                    env.IMAGE_TAG = shortSha ? shortSha : "build-${env.BUILD_NUMBER}"
                    env.PORTAL_IMAGE = "${env.IMAGE_REPO}:${env.IMAGE_TAG}"
                    echo "Building and testing image: ${env.PORTAL_IMAGE}"
                }
                script {
                    if (isUnix()) {
                        sh 'docker version && docker compose version'
                    } else {
                        bat 'docker version && docker compose version'
                    }
                }
            }
        }

        stage('Build') {
            steps {
                script {
                    if (isUnix()) {
                        sh "docker build -t ${env.PORTAL_IMAGE} -t ${env.IMAGE_REPO}:latest ."
                    } else {
                        bat "docker build -t ${env.PORTAL_IMAGE} -t ${env.IMAGE_REPO}:latest ."
                    }
                }
            }
        }

        stage('Test with Docker') {
            steps {
                script {
                    if (isUnix()) {
                        sh '''
                          mkdir -p test-reports
                          rm -f test-reports/docker-junit.xml
                          docker run --rm \
                            --name portal-test-${BUILD_NUMBER} \
                            -e NODE_ENV=test \
                            -e JEST_JUNIT_OUTPUT_DIR=/reports \
                            -e JEST_JUNIT_OUTPUT_NAME=docker-junit.xml \
                            -v "$(pwd)/test-reports:/reports" \
                            ${PORTAL_IMAGE} \
                            npx jest --runInBand --ci --reporters=default --reporters=jest-junit
                        '''
                    } else {
                        bat '''
                          if not exist test-reports mkdir test-reports
                          if exist test-reports\\docker-junit.xml del /q test-reports\\docker-junit.xml
                          docker run --rm ^
                            --name portal-test-%BUILD_NUMBER% ^
                            -e NODE_ENV=test ^
                            -e JEST_JUNIT_OUTPUT_DIR=/reports ^
                            -e JEST_JUNIT_OUTPUT_NAME=docker-junit.xml ^
                            -v "%CD%\\test-reports:/reports" ^
                            %PORTAL_IMAGE% ^
                            npx jest --runInBand --ci --reporters=default --reporters=jest-junit
                        '''
                    }
                }
            }
        }

        stage('Test with Compose') {
            steps {
                script {
                    if (isUnix()) {
                        sh '''
                          mkdir -p test-reports
                          rm -f test-reports/compose-junit.xml
                          REPORT_DIR="$(pwd)/test-reports" docker compose --profile test run --rm --name portal-compose-test-${BUILD_NUMBER} tests
                        '''
                    } else {
                        bat '''
                          if not exist test-reports mkdir test-reports
                          if exist test-reports\\compose-junit.xml del /q test-reports\\compose-junit.xml
                          set REPORT_DIR=%CD%\\test-reports
                          docker compose --profile test run --rm --name portal-compose-test-%BUILD_NUMBER% tests
                        '''
                    }
                }
            }
        }

        stage('Push Image to Docker Hub') {
            steps {
                script {
                    withCredentials([usernamePassword(
                        credentialsId: env.DOCKER_CRED_ID,
                        usernameVariable: 'DH_USER',
                        passwordVariable: 'DH_PASS'
                    )]) {
                        if (isUnix()) {
                            sh '''
                              echo "$DH_PASS" | docker login -u "$DH_USER" --password-stdin
                              docker push ${PORTAL_IMAGE}
                              docker push ${IMAGE_REPO}:latest
                              docker logout
                            '''
                        } else {
                            bat '''
                              set "TEMP_DOCKER_CFG=%WORKSPACE%\\.docker-ci"
                              if not exist "%TEMP_DOCKER_CFG%" mkdir "%TEMP_DOCKER_CFG%"
                              echo {}> "%TEMP_DOCKER_CFG%\\config.json"
                              echo %DH_PASS%| docker --config "%TEMP_DOCKER_CFG%" login -u "%DH_USER%" --password-stdin
                              docker --config "%TEMP_DOCKER_CFG%" push %PORTAL_IMAGE%
                              docker --config "%TEMP_DOCKER_CFG%" push %IMAGE_REPO%:latest
                              docker --config "%TEMP_DOCKER_CFG%" logout
                              rmdir /s /q "%TEMP_DOCKER_CFG%" 2>nul
                            '''
                        }
                    }
                }
            }
        }

        stage('Deploy') {
            steps {
                script {
                    if (isUnix()) {
                        sh '''
                          docker rm -f assignment-portal 2>/dev/null || true
                          docker compose up -d --no-build portal
                        '''
                    } else {
                        bat '''
                          docker rm -f assignment-portal 2>nul
                          docker compose up -d --no-build portal
                        '''
                    }
                }
            }
        }

        stage('Health Check') {
            steps {
                script {
                    if (isUnix()) {
                        sh '''
                          echo "Waiting for portal container health check..."
                          for i in $(seq 1 18); do
                            STATUS=$(docker inspect --format '{{.State.Health.Status}}' assignment-portal 2>/dev/null || echo "starting")
                            echo "Attempt $i: container health = $STATUS"
                            if [ "$STATUS" = "healthy" ]; then
                              CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:${HOST_PORT}/api/health)
                              echo "HTTP /api/health returned $CODE"
                              if [ "$CODE" = "200" ]; then
                                exit 0
                              fi
                            fi
                            sleep 3
                          done
                          echo "ERROR: Portal failed health check!"
                          exit 1
                        '''
                    } else {
                        bat '''
                          powershell -NoProfile -Command ^
                            "$ok=$false; for($i=1;$i -le 18;$i++){ " ^
                            "$s=(docker inspect --format '{{.State.Health.Status}}' assignment-portal 2>$null); " ^
                            "Write-Host \"Attempt $i: health=$s\"; " ^
                            "if($s -eq 'healthy'){ " ^
                            "try { $r=Invoke-WebRequest -Uri 'http://localhost:%HOST_PORT%/api/health' -UseBasicParsing -TimeoutSec 5; " ^
                            "Write-Host \"HTTP /api/health -> $($r.StatusCode) $($r.Content)\"; " ^
                            "if($r.StatusCode -eq 200){ $ok=$true; break } } catch {} } " ^
                            "Start-Sleep -Seconds 3 }; " ^
                            "if(-not $ok){ Write-Host 'ERROR: Portal failed health check!'; exit 1 }"
                        '''
                    }
                }
            }
        }
    }

    post {
        always {
            // Publish JUnit test results for both Docker and Compose runs
            junit allowEmptyResults: true, testResults: 'test-reports/*.xml'
            // Ensure temporary test containers are removed even on failure
            script {
                if (isUnix()) {
                    sh '''
                      docker rm -f portal-test-${BUILD_NUMBER} 2>/dev/null || true
                      docker rm -f portal-compose-test-${BUILD_NUMBER} 2>/dev/null || true
                    '''
                } else {
                    bat '''
                      docker rm -f portal-test-%BUILD_NUMBER% 2>nul
                      docker rm -f portal-compose-test-%BUILD_NUMBER% 2>nul
                      exit /b 0
                    '''
                }
            }
        }
    }
}
