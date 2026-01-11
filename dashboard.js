document.addEventListener('DOMContentLoaded', function () {
    // Get current user
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }

    // Wait for Firebase to be initialized
    const checkFirebase = setInterval(function () {
        if (window.db) {
            clearInterval(checkFirebase);
            initDashboard();
        }
    }, 100);

    // --- helpers for timestamps & fallbacks ---
    function toMillis(v) {
        if (!v) return 0;
        if (typeof v === 'number') return v;
        if (typeof v === 'string') {
            const t = Date.parse(v);
            return isNaN(t) ? 0 : t;
        }
        // Firestore Timestamp
        if (typeof v.toMillis === 'function') return v.toMillis();
        if (v.seconds != null) return v.seconds * 1000 + Math.floor((v.nanoseconds || 0) / 1e6);
        return 0;
    }
    function pickDocTimestampData(data) {
        // prefer 'timestamp', then 'createdAt', then 'submittedAt'
        return data.timestamp ?? data.createdAt ?? data.submittedAt ?? null;
    }

    async function getLatestDocByTimestamp(queryRef, whereUserId) {
        // Try server-side orderBy first
        try {
            const snap = await queryRef
                .where('userId', '==', whereUserId)
                .orderBy('timestamp', 'desc')
                .limit(1)
                .get();
            if (!snap.empty) return snap.docs[0];
        } catch (e) {
            console.warn('orderBy(timestamp) failed (likely missing index) — falling back to client sort.', e);
        }
        // Fallback: fetch all for this user and sort in JS by timestamp/createdAt/submittedAt
        const allSnap = await queryRef.where('userId', '==', whereUserId).get();
        if (allSnap.empty) return null;
        const sorted = allSnap.docs.sort((a, b) => {
            const ta = toMillis(pickDocTimestampData(a.data()));
            const tb = toMillis(pickDocTimestampData(b.data()));
            return tb - ta; // desc
        });
        return sorted[0] || null;
    }

    function initDashboard() {
        console.log("Dashboard initialized");

        // Display user info
        const userInfoElement = document.getElementById('userInfo');
        if (userInfoElement) {
            userInfoElement.textContent = `Welcome, ${currentUser.name || currentUser.username}`;
        }

        // Reference to UI elements
        const childrenList = document.getElementById('childrenList');
        const childDetails = document.getElementById('childDetails');
        const noSelection = document.getElementById('noSelection');

        // Fetch child data from Firestore based on parent account
       // Fetch child data from Firestore based on parent account
async function fetchChildData() {
  try {
    console.log("Fetching child data for parent:", currentUser.id);
    showLoading(childrenList, 'Loading child information...');

    const parentDoc = await window.db.collection('parents').doc(currentUser.id).get();

    if (!parentDoc.exists) {
      console.error("No parent document found for ID:", currentUser.id);
      childrenList.innerHTML = '<li class="no-data">No parent information found</li>';
      return;
    }

    const parentData = parentDoc.data();
    console.log("Parent data:", parentData);

    // Support for multiple children
    const childList = parentData.childNames || parentData.children || [];

    if (!childList.length) {
      childrenList.innerHTML = '<li class="no-data">No children associated with this account</li>';
      return;
    }

    // Clear loading state
    childrenList.innerHTML = '';

    // Create list items for each child
    // childList.forEach(child => {
    //   const childName = typeof child === 'string' ? child : child.name;
    //   const li = document.createElement('li');
    //   li.textContent = childName;
    //   li.dataset.name = childName;

    //   li.addEventListener('click', () => showChildDetails(childName));
    //   childrenList.appendChild(li);
    // });
    childList.forEach(child => {
  const childName = typeof child === 'string' ? child : child.name;
  const li = document.createElement('li');
  li.textContent = childName;
  li.dataset.name = childName;

  li.addEventListener('click', () => {
    // ✅ Remove active class from all children
    document.querySelectorAll('#childrenList li').forEach(item => {
      item.classList.remove('active-child');
    });

    // ✅ Add active class to clicked child
    li.classList.add('active-child');

    // Load child details
    showChildDetails(childName);
  });

  childrenList.appendChild(li);
});


    // Automatically show first child's details
    const firstChildName = typeof childList[0] === 'string' ? childList[0] : childList[0].name;
    showChildDetails(firstChildName);

  } catch (error) {
    console.error('Error fetching child data:', error);
    childrenList.innerHTML = '<li class="error">Error loading child information</li>';
    showError('Failed to load child data. Please try again.');
  }
}


        // Function to show child details
        async function showChildDetails(childName) {
            try {
                console.log("Loading details for child:", childName);

                const loadingMsg = document.createElement('div');
                loadingMsg.className = 'loading';
                loadingMsg.textContent = 'Loading child details...';

                const responsesListEl = document.getElementById('responsesList');
                const resultsContainerEl = document.getElementById('resultsContainer');
                if (responsesListEl) { responsesListEl.innerHTML = ''; responsesListEl.appendChild(loadingMsg.cloneNode(true)); }
                if (resultsContainerEl) { resultsContainerEl.innerHTML = ''; resultsContainerEl.appendChild(loadingMsg.cloneNode(true)); }

                // Get student document
                const studentsRef = window.db.collection('students');
                const studentSnapshot = await studentsRef.where('FullName', '==', childName).get();

                if (studentSnapshot.empty) {
                    console.error("No student found with name:", childName);
                    if (childDetails) childDetails.innerHTML = '<div class="no-data">No student record found</div>';
                    return;
                }

                const studentDoc = studentSnapshot.docs[0];
                const studentData = studentDoc.data();
                const studentId = studentDoc.id;

                console.log("Student data:", studentData);

                // --- Fetch LATEST responses doc (which contains answers[]) ---
                const responsesRef = window.db.collection('responses');
                const latestResponseDoc = await getLatestDocByTimestamp(responsesRef, studentId);
                const latestResponses = latestResponseDoc ? [{ id: latestResponseDoc.id, ...latestResponseDoc.data() }] : [];

                console.log("Latest response doc:", latestResponses);

                // --- Fetch LATEST results doc ---
                const resultsRef = window.db.collection('results');
                const latestResultDoc = await getLatestDocByTimestamp(resultsRef, studentId);
                const latestResult = latestResultDoc ? latestResultDoc.data() : null;

                console.log("Latest result:", latestResult);

                // --- Update the UI ---
                updateChildUI(studentData, latestResponses, latestResult);

            } catch (error) {
                console.error('Error loading child details:', error);
                showError('Failed to load child details. Please try again.');
            }
        }

        // Function to update UI with child data
        function updateChildUI(studentData, responses, results) {
            try {
                console.log("Updating child UI with:", studentData);

                const nameHeading = document.getElementById('childName');
                const nameValue = document.getElementById('childNameValue');
                const gradeValue = document.getElementById('childGrade');
                const sectionValue = document.getElementById('childSection');

                if (nameHeading) nameHeading.textContent = studentData.FullName || 'Unnamed Child';
                if (nameValue) nameValue.textContent = studentData.FullName || 'Unnamed Child';
                if (gradeValue) gradeValue.textContent = studentData.GradeLevel || 'N/A';
                if (sectionValue) sectionValue.textContent = studentData.Section || 'N/A';

                // --- Responses (answers array inside latest doc) ---
                const responsesList = document.getElementById('responsesList');
                if (responsesList) {
                    responsesList.innerHTML = '';
                    if (!responses.length) {
                        responsesList.innerHTML = '<div class="no-data">No responses found</div>';
                    } else {
                        const latest = responses[0];
                        const answers = Array.isArray(latest.answers) ? latest.answers : [];
                        if (!answers.length) {
                            responsesList.innerHTML = '<div class="no-data">No answers recorded in latest response</div>';
                        } else {
                            answers.forEach(ans => {
                                const responseEl = document.createElement('div');
                                responseEl.className = 'response-item';

                                const code = (ans && ans.questionCode) || "No Code";
                                const text = (ans && ans.questionText) || "No Question";
                                const answer = (ans && ans.selectedAnswer) || "No Answer";

                                responseEl.innerHTML = `
                                    <p><strong>${code}:</strong> ${text}</p>
                                    <p>Answer: ${answer}</p>
                                `;
                                responsesList.appendChild(responseEl);
                            });
                        }
                    }
                }

                // --- Results ---
                const resultsContainer = document.getElementById('resultsContainer');
                if (resultsContainer) {
                    resultsContainer.innerHTML = '';
                    if (results) {
                        const disorderEl = document.createElement('div');
                        disorderEl.className = 'result-item';
                        disorderEl.innerHTML = `
                            <h3>Predicted Disorder</h3>
                            <p class="disorder">${results.predictedDisorder || 'No disorder predicted'}</p>
                        `;
                        resultsContainer.appendChild(disorderEl);

                        if (results.scores && typeof results.scores === 'object') {
                            const scoresEl = document.createElement('div');
                            scoresEl.className = 'scores-item';

                            let scoresHTML = '<h3>Scores</h3><ul>';
                            for (const [key, value] of Object.entries(results.scores)) {
                                scoresHTML += `<li><strong>${key}:</strong> ${value}</li>`;
                            }
                            scoresHTML += '</ul>';

                            scoresEl.innerHTML = scoresHTML;
                            resultsContainer.appendChild(scoresEl);

                            updateResultChart(results.scores);
                        }
                    } else {
                        resultsContainer.innerHTML = '<div class="no-data">No assessment results available</div>';
                    }
                }

                // --- Latest Recommendation (capital R) ---
                    const recommendationCard = document.getElementById('latestRecommendation');
                    const recommendationText = document.getElementById('recommendationText');

                    if (recommendationCard && recommendationText) {
                        if (results && results.Recommendation) {
                            recommendationText.textContent = results.Recommendation;
                            recommendationCard.classList.remove('hidden');
                        } else {
                            recommendationText.textContent = 'No recommendation available.';
                            recommendationCard.classList.remove('hidden');
                        }
                    }


                // Show details, hide placeholder
                const childDetails = document.getElementById('childDetails');
                const noSelection = document.getElementById('noSelection');
                if (childDetails) childDetails.classList.remove('hidden');
                if (noSelection) noSelection.classList.add('hidden');

            } catch (error) {
                console.error('Error updating UI:', error);
                showError('Failed to display child details. Please try again.');
            }
        }

        // Function to update the result chart
        function updateResultChart(scores) {
            try {
                const canvas = document.getElementById('resultChart');
                if (!canvas) return;
                const ctx = canvas.getContext('2d');

                if (window.resultChartInstance) {
                    window.resultChartInstance.destroy();
                }

                const labels = Object.keys(scores);
                const values = Object.values(scores);

                window.resultChartInstance = new Chart(ctx, {
                    type: 'bar',
                    data: {
                        labels: labels,
                        datasets: [{
                            label: 'Scores',
                            data: values,
                            backgroundColor: [
                                'rgba(54, 162, 235, 0.5)',
                                'rgba(75, 192, 192, 0.5)',
                                'rgba(255, 206, 86, 0.5)',
                                'rgba(153, 102, 255, 0.5)',
                                'rgba(255, 99, 132, 0.5)'
                            ],
                            borderColor: [
                                'rgba(54, 162, 235, 1)',
                                'rgba(75, 192, 192, 1)',
                                'rgba(255, 206, 86, 1)',
                                'rgba(153, 102, 255, 1)',
                                'rgba(255, 99, 132, 1)'
                            ],
                            borderWidth: 1
                        }]
                    },
                    options: {
                        scales: {
                            y: { beginAtZero: true, max: 100 }
                        },
                        responsive: true,
                        maintainAspectRatio: false
                    }
                });                                        
            } catch (error) {
                console.error('Error creating chart:', error);
                const chartContainer = document.querySelector('.result-chart');
                if (chartContainer) {
                    chartContainer.innerHTML = '<div class="no-data">Error displaying chart</div>';
                }
            }
        }
        


        // Helper function to show loading state
        function showLoading(element, message = 'Loading...') {
            if (element) {
                element.innerHTML = `<div class="loading">${message}</div>`;
            }
        }

        // Initial data fetch
        fetchChildData();

        // --- Toggle View/Hide Responses ---
        const toggleBtn = document.getElementById("toggleResponsesBtn");
        const responsesListEl = document.getElementById("responsesList");

        if (toggleBtn && responsesListEl) {
            toggleBtn.addEventListener("click", () => {
                if (responsesListEl.style.display === "none") {
                    responsesListEl.style.display = "block";
                    toggleBtn.textContent = "Hide";
                } else {
                    responsesListEl.style.display = "none";
                    toggleBtn.textContent = "View";
                }
            });
        }

        // Sidebar navigation
const navButtons = document.querySelectorAll(".nav-btn");
const sections = document.querySelectorAll(".section-content");

navButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    const target = btn.getAttribute("data-section");

    // Hide all sections
    sections.forEach(sec => sec.classList.add("hidden"));

    // Show selected section
    document.getElementById(target).classList.remove("hidden");

    // Optional: highlight active button
    navButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  });
});





    }
});
