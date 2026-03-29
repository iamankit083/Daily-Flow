import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Target, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

export default function Auth() {
  const { login, register, isLoggingIn, isRegistering } = useAuth();
  const { toast } = useToast();
  
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login({ data: { email: loginEmail, password: loginPassword } });
    } catch (err: any) {
      toast({
        title: "Login failed",
        description: err.message || "Please check your credentials and try again.",
        variant: "destructive"
      });
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regPassword.length < 8) {
      toast({
        title: "Password too short",
        description: "Password must be at least 8 characters long.",
        variant: "destructive"
      });
      return;
    }
    try {
      await register({ data: { name: regName, email: regEmail, password: regPassword } });
    } catch (err: any) {
      toast({
        title: "Registration failed",
        description: err.message || "Something went wrong during registration.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-screen bg-background flex grid lg:grid-cols-2">
      {/* Decorative Left Side */}
      <div className="hidden lg:flex flex-col justify-center p-16 bg-primary/5 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-32 -mt-32 w-96 h-96 bg-primary/20 rounded-full blur-3xl opacity-50"></div>
        <div className="absolute bottom-0 left-0 -ml-32 -mb-32 w-96 h-96 bg-primary/30 rounded-full blur-3xl opacity-50"></div>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="z-10 max-w-lg"
        >
          <div className="inline-flex items-center gap-2 text-primary font-display font-bold text-3xl mb-8">
            <div className="bg-primary/20 p-2 rounded-xl">
              <Target className="w-8 h-8" />
            </div>
            DailyFlow
          </div>
          <h1 className="text-5xl font-display font-extrabold text-foreground leading-tight mb-6">
            Build better habits, <br />
            <span className="text-primary">one day at a time.</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Track your progress, build streaks, and get personalized advice from your AI Coach.
          </p>
          <div className="flex gap-4 items-center">
            <div className="flex -space-x-4">
              {[1,2,3,4].map((i) => (
                <div key={i} className="w-12 h-12 rounded-full border-4 border-background bg-secondary flex items-center justify-center text-xl">
                  {['💪','🏃','📚','🧘'][i-1]}
                </div>
              ))}
            </div>
            <p className="font-medium text-muted-foreground">Join thousands building better routines.</p>
          </div>
        </motion.div>
      </div>

      {/* Auth Form Right Side */}
      <div className="flex items-center justify-center p-8 relative">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          <div className="lg:hidden flex items-center justify-center gap-2 text-primary font-display font-bold text-3xl mb-8">
            <Target className="w-8 h-8" />
            DailyFlow
          </div>

          <Card className="border-0 shadow-2xl shadow-black/5 bg-background/60 backdrop-blur-xl rounded-2xl overflow-hidden">
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 p-1 bg-muted/50 m-2 rounded-xl w-[calc(100%-16px)]">
                <TabsTrigger value="login" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all py-2">Login</TabsTrigger>
                <TabsTrigger value="register" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all py-2">Create Account</TabsTrigger>
              </TabsList>
              
              <TabsContent value="login">
                <form onSubmit={handleLogin}>
                  <CardHeader>
                    <CardTitle className="text-2xl font-display">Welcome back</CardTitle>
                    <CardDescription>Enter your credentials to access your dashboard.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Email</label>
                      <Input 
                        type="email" 
                        placeholder="you@example.com" 
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="rounded-xl px-4 py-6 bg-muted/30 focus-visible:ring-primary/20"
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Password</label>
                      <Input 
                        type="password" 
                        placeholder="••••••••" 
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="rounded-xl px-4 py-6 bg-muted/30 focus-visible:ring-primary/20"
                        required 
                      />
                    </div>
                    <Button 
                      type="submit" 
                      disabled={isLoggingIn}
                      className="w-full rounded-xl py-6 mt-4 text-base font-medium shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all hover:-translate-y-0.5"
                    >
                      {isLoggingIn ? "Logging in..." : "Log In"}
                      {!isLoggingIn && <ArrowRight className="w-5 h-5 ml-2" />}
                    </Button>
                  </CardContent>
                </form>
              </TabsContent>

              <TabsContent value="register">
                <form onSubmit={handleRegister}>
                  <CardHeader>
                    <CardTitle className="text-2xl font-display">Create an account</CardTitle>
                    <CardDescription>Start tracking your habits today.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Full Name</label>
                      <Input 
                        type="text" 
                        placeholder="Jane Doe" 
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        className="rounded-xl px-4 py-6 bg-muted/30 focus-visible:ring-primary/20"
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Email</label>
                      <Input 
                        type="email" 
                        placeholder="you@example.com" 
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="rounded-xl px-4 py-6 bg-muted/30 focus-visible:ring-primary/20"
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Password (min 8 chars)</label>
                      <Input 
                        type="password" 
                        placeholder="••••••••" 
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="rounded-xl px-4 py-6 bg-muted/30 focus-visible:ring-primary/20"
                        required 
                        minLength={8}
                      />
                    </div>
                    <Button 
                      type="submit" 
                      disabled={isRegistering}
                      className="w-full rounded-xl py-6 mt-4 text-base font-medium shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all hover:-translate-y-0.5"
                    >
                      {isRegistering ? "Creating account..." : "Sign Up"}
                      {!isRegistering && <ArrowRight className="w-5 h-5 ml-2" />}
                    </Button>
                  </CardContent>
                </form>
              </TabsContent>
            </Tabs>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
