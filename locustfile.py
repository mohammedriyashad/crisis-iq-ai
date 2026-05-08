from locust import HttpUser, task, between

class CrisisIQUser(HttpUser):
    # Simulate a user waiting between 1 and 3 seconds between actions
    wait_time = between(1, 3)

    @task
    def load_homepage(self):
        # We only hit the homepage to test Cloud Run's ability to serve the app.
        # We avoid hitting the /api/analyze endpoint to prevent burning through your Gemini API quotas or incurring AI costs!
        self.client.get("/")
